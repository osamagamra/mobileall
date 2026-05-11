/* eslint-disable prefer-const */
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as moment from 'moment';
import * as _ from 'lodash';
import mongoose, { Model, Types } from 'mongoose';
import { Comments } from 'src/comments/comments.schema';
import { CommentsService } from 'src/comments/comments.service';
import { User } from 'src/user/user.schema';
import { cra, craDocument, PopulatedCra } from './cra.schema';
import { activity, craDTO } from './dtos/craDTO';
import { NotificationService } from '../notification/notification.service';
import Holidays, * as HolidayDefinition from 'date-holidays';
import { UserService } from 'src/user/user.service';
import { variableDePaieConfigService } from 'src/variableDePaieConfig/variableDePaieConfig.service';
import { NoteFraisService } from 'src/NoteFrais/NoteFrais.service';
import { VariableDePaieService } from 'src/variableDePaie/variableDePaie.service';
import { CraConfigService } from 'src/configuration/CRAconfig/craConfig.service';
import { PaymentService } from './../payment/payment.service';
import { GlobalVarService } from 'src/configuration/globalVariableSettings/globalVar.service';
import { CompteResDocument } from 'src/compteResultat/compte-res.schema';
import { BCService } from 'src/configuration/BC/BC.service';
import { Request } from 'express';
import { EventEmitter2 } from '@nestjs/event-emitter';

type WorkdayType = 'ouvrable' | 'ouvre';

export interface WorkdaysOptions {
  type?: WorkdayType;
  holidayTypes?: string[];
  state?: string;
  region?: string;
  includeEnd?: boolean;
  returnDates?: boolean;
}

function parseYMD(ymd: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    throw new BadRequestException(
      `Invalid date format "${ymd}". Use YYYY-MM-DD.`,
    );
  }
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function formatYMD(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

@Injectable()
export class CRAService {
  constructor(
    @InjectModel('CRA')
    private readonly craModule: Model<craDocument>,
    @InjectModel('CompteRes')
    private readonly CompteResModel: Model<CompteResDocument>,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
    private readonly variableDePaieConfigService: variableDePaieConfigService,
    private readonly noteFraisService: NoteFraisService,
    private readonly variableDePaieService: VariableDePaieService,
    private readonly craConfigService: CraConfigService,
    private readonly PaymentService: PaymentService,
    private readonly GlobalVarService: GlobalVarService,
    private readonly BCService: BCService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ─── HELPERS ─────────────────────────────────────────────────────────────────

  private getUserDisplayName(user: any): string {
    return (
      user?.profileData?.header?.username ||
      user?.profileData?.header?.fullName ||
      user?.name ||
      'Utilisateur'
    );
  }

  // ─── CRA ─────────────────────────────────────────────────────────────────────

  // ✅ OPT: .lean() sur findOne, create() seul (sans .save() redondant)
  async addcra(craDTO: craDTO): Promise<any> {
    try {
      const { date, userId } = craDTO;
      const cra = await this.craModule.findOne({ userId, date }).lean();

      if (!cra) {
        return await this.craModule.create({
          ...craDTO,
          date,
          status: 'init',
        });
      } else if (cra.status !== 'validated') {
        return await this.craModule.findByIdAndUpdate(
          cra._id,
          {
            status:
              cra.status === 'waitingtoactivate' ? 'waitingtoactivate' : 'init',
            userId: craDTO.userId ?? cra.userId,
            date: craDTO.date ?? cra.date,
            listOfActivity: craDTO.listOfActivity ?? cra.listOfActivity,
            totalTickets: craDTO?.totalTickets ?? cra?.totalTickets,
          },
          { new: true, lean: true },
        );
      } else {
        return new HttpException('cra is validated', HttpStatus.FORBIDDEN);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  // ✅ OPT: .lean() ajouté
  async findAllCRAByMonth(month: string): Promise<cra[] | undefined> {
    const cra = await this.craModule
      .find({ date: month })
      .populate([
        {
          path: 'userId',
          select: 'profileData',
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra || cra.length === 0) {
      throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
    }
    return cra as any;
  }

  // ✅ OPT: .lean() ajouté
  async findAllCRAByMonthsAndUserIds(filter: any): Promise<cra[] | undefined> {
    const cra = await this.craModule
      .find({ $or: filter })
      .populate([
        {
          path: 'userId',
          select: 'profileData',
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra || cra.length === 0) {
      throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
    }
    return cra as any;
  }

  async findUsersCRAs(user: any, cra: any): Promise<any | undefined> {
    const carFelterd: any = cra.filter((el: any) =>
      new Types.ObjectId(el?.userId?._id).equals(user?._id),
    );
    return {
      userId: user,
      craByUser: _.isEmpty(carFelterd) ? null : carFelterd,
    };
  }

  // ✅ OPT: Promise.all pour les 3 appels DB indépendants + .lean() sur CRA
  async findAllCRAByFilter(filter: any): Promise<any | undefined> {
    // ─── Helpers BC ──────────────────────────────────────────────────────────
    const parseBCDate = (d: any) => {
      if (!d) return moment.invalid();
      return moment(
        d instanceof Date ? d : String(d),
        ['DD-MM-YYYY', 'YYYY-MM-DD', moment.ISO_8601],
        true,
      );
    };

    const monthOverlapsBC = (monthYYYYMM: string, bc: any) => {
      const mStart = moment(monthYYYYMM, 'YYYY-MM').startOf('month');
      const mEnd = moment(monthYYYYMM, 'YYYY-MM').endOf('month');
      const s = parseBCDate(bc?.BCByUser?.startdate);
      const e = parseBCDate(bc?.BCByUser?.enddate);
      if (!s.isValid() || !e.isValid()) return false;
      return mStart.isSameOrBefore(e, 'day') && mEnd.isSameOrAfter(s, 'day');
    };

    const bcSortKey = (bc: any) => {
      const e = parseBCDate(bc?.BCByUser?.enddate);
      if (e.isValid()) return e.valueOf();
      const s = parseBCDate(bc?.BCByUser?.startdate);
      if (s.isValid()) return s.valueOf();
      const u = moment(bc?.BCByUser?.updatedAt || bc?.BCByUser?.createdAt || 0);
      return u.isValid() ? u.valueOf() : 0;
    };

    const pickLastBCForUser = (userId: any, monthRef?: string | null) => {
      const userObjId = new Types.ObjectId(userId);
      const all = (bcList || []).filter(
        (bc) =>
          bc?.BCByUser?.consultant?._id &&
          new Types.ObjectId(bc?.BCByUser?.consultant?._id).equals(userObjId),
      );
      if (!all.length) return null;
      const nonArchived = all.filter(
        (bc) => String(bc?.BCByUser?.status || '').toLowerCase() !== 'archived',
      );
      let pool = nonArchived.length ? nonArchived : all;
      if (monthRef && !_.isEmpty(monthRef)) {
        const covering = pool.filter((bc) => monthOverlapsBC(monthRef, bc));
        if (covering.length) pool = covering;
      }
      return _.maxBy(pool, bcSortKey) || null;
    };

    const statusClinetFilter = Array.isArray(filter?.statusClinet)
      ? _.compact(filter.statusClinet)
      : [];

    const matchesStatusClinetFilter = (entry: any) => {
      const normalizedClientStatus = _.toLower(
        _.trim(
          !_.isNil(entry?.craByUser?.clientStatus)
            ? String(entry?.craByUser?.clientStatus)
            : '',
        ),
      );
      const hasCRA = !_.isNil(entry?.craByUser);
      const isSigned = normalizedClientStatus === 'signed';
      const isWaitingForSignature =
        normalizedClientStatus === 'sent' ||
        normalizedClientStatus === 'received';
      const isNotSigned =
        !hasCRA ||
        _.isEmpty(normalizedClientStatus) ||
        (!isSigned && !isWaitingForSignature);

      return statusClinetFilter.some((statusClinet: string) => {
        switch (statusClinet) {
          case 'signed':         return isSigned;
          case 'waitingForSignature': return isWaitingForSignature;
          case 'notSigned':      return isNotSigned;
          default:               return false;
        }
      });
    };

    const objectFilter: any = {
      date: { $regex: `${filter?.month ?? ''}.*`, $options: 'i' },
    };

    // ✅ 3 appels DB en parallèle au lieu de séquentiel
    const [bcList, cra, usersData] = await Promise.all([
      this.BCService.findBCByFilters({}).then((res: any) => res?.data ?? res ?? []).catch(() => []),
      this.craModule
        .find(objectFilter)
        .populate([
          {
            path: 'userId',
            populate: [
              { path: 'offer', model: 'Offer' },
              { path: 'client', model: 'Company' },
            ],
          },
          { path: 'invoice' },
        ])
        .lean(),
      this.userService.findUsersMembers().catch(() => []),
    ]);

    if (!cra || cra.length === 0) {
      throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
    }

    // ─── Filtrage utilisateurs ────────────────────────────────────────────────
    let users: any[] = usersData;

    if (!_.isNil(filter?.month) && !_.isEmpty(filter?.month)) {
      users = usersData.filter((user: any) => {
        if (
          (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
          moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
            moment(filter?.month, 'YYYY-MM'),
            'month',
          )
        ) {
          return true;
        } else {
          if (
            moment(filter?.month, 'YYYY-MM').isAfter(
              moment(user?.dateOfEnd, 'YYYY-MM-DD'),
              'month',
            ) ||
            moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
              moment(filter?.month, 'YYYY-MM'),
              'month',
            )
          ) {
            return false;
          } else return true;
        }
      });
    }

    if (!_.isEmpty(filter?.consultant)) {
      users = users.filter((user: any) =>
        user.profileData?.header?.username
          ?.toLowerCase()
          .includes(filter?.consultant?.toLowerCase()),
      );
    }

    if (!_.isEmpty(filter?.type)) {
      users = users.filter((user: any) =>
        filter?.type?.includes(user?.jobStatus),
      );
    }

    if (!_.isEmpty(filter?.company)) {
      users = users.filter((el: any) =>
        filter?.company?.includes(el?.client?.name),
      );
    }

    // ─── Construction du résultat ─────────────────────────────────────────────
    let result: any[] = [];
    if (users) {
      const arrayOfPromise = users.map((u: any) => this.findUsersCRAs(u, cra));

      await Promise.all(arrayOfPromise)
        .then((res) => {
          result = _.compact(res);
        })
        .catch((err) => {
          throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
        });

      let finalResult: any[] = [];

      result.forEach((el) => {
        if (el?.craByUser?.length > 0) {
          el.craByUser.forEach((elm) => {
            let totalnb = 0;

            if (!_.isEmpty(elm)) {
              const startOfMonth = moment(elm?.date, 'YYYY-MM')
                .startOf('month')
                .format('YYYY-MM-DD');
              const endOfMonth = moment(elm?.date, 'YYYY-MM')
                .add(1, 'month')
                .startOf('month')
                .format('YYYY-MM-DD');

              elm?.listOfActivity
                .filter(
                  (ev) =>
                    ev.extendedProps.categorie === 'travail' &&
                    !_.lowerCase(ev.extendedProps.activity).includes('astreinte') &&
                    !_.lowerCase(ev.extendedProps.activity).includes('hno'),
                )
                .filter(
                  (ev) =>
                    moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) &&
                    moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth),
                )
                .forEach((ev) => {
                  const diffday = moment(ev.end, 'YYYY-MM-DD').diff(
                    moment(ev.start, 'YYYY-MM-DD'),
                    'days',
                  );
                  if (diffday === 0) totalnb += Number(ev.extendedProps.nb);
                  else totalnb += diffday * Number(ev.extendedProps.nb);
                });
            }

            const monthRef = elm?.date || filter?.month || null;
            const bcUserLast = pickLastBCForUser(el.userId, monthRef);

            finalResult.push({
              craByUser: elm,
              userId: el.userId,
              bcUser: bcUserLast,
              nbWorkingDaysFR: bcUserLast?.daysInWorking || 0,
              userWorkingday: bcUserLast?.nbworkingDays || 0,
              totalnb,
            });
          });
        } else if (el?.craByUser === null) {
          const monthRef = filter?.month || null;
          const bcUserLast = pickLastBCForUser(el.userId, monthRef);

          finalResult.push({
            craByUser: null,
            userId: el.userId,
            bcUser: bcUserLast,
            nbWorkingDaysFR: bcUserLast?.daysInWorking || 0,
            userWorkingday: bcUserLast?.nbworkingDays || 0,
            totalnb: 0,
          });
        }
      });

      // ─── Post-filtres ───────────────────────────────────────────────────────
      if (!_.isEmpty(filter?.status)) {
        finalResult = finalResult.filter((el: any) =>
          filter?.status.includes(
            !_.isNil(el?.craByUser) ? el?.craByUser?.status : 'not Found',
          ),
        );
      }

      if (!_.isEmpty(statusClinetFilter)) {
        finalResult = finalResult.filter((el: any) =>
          matchesStatusClinetFilter(el),
        );
      }

      if (!_.isEmpty(filter?.invoice)) {
        finalResult = finalResult.filter((el: any) =>
          filter?.invoice?.includes(
            !_.isNil(el?.craByUser?.invoice) ? 'true' : 'false',
          ),
        );
      }

      const sorted = _.sortBy(finalResult, [
        (o: any) => String(o.userId?.profileData?.header?.username),
      ]);

      const total = sorted.length;
      const limit = Number(filter?.limit) || 0;
      const page  = Number(filter?.page)  || 1;
      const skip  = (page - 1) * limit;

      const data = limit > 0 ? sorted.slice(skip, skip + limit) : sorted;

      return { data, total };
    }

    return { data: [], total: 0 };
  }

  // ✅ OPT: .lean() ajouté
  async getMonthNBDaysWorkedStatus(
    userId: string,
    month: string,
  ): Promise<any | undefined> {
    const startOfMonth = moment(month, 'YYYY-MM')
      .startOf('month')
      .format('YYYY-MM-DD');
    const endOfMonth = moment(month, 'YYYY-MM')
      .month(moment(month, 'YYYY-MM').month() + 1)
      .startOf('month')
      .format('YYYY-MM-DD');

    const cra = await this.craModule
      .findOne({ userId, status: 'validated', date: month })
      .populate({ path: 'userId' })
      .lean();

    if (!cra) {
      return {
        nbDays: 0,
        status: 'CRA not found',
        userId,
        userInfo: null,
        CRAinfo: null,
        CRAConf: null,
      };
    }

    const CraConf = await this.craConfigService.findCraConfigByUserId(userId);
    let totalnb = 0;

    (cra?.listOfActivity as any[])
      .filter(
        (ev) =>
          ev.extendedProps.categorie === 'travail' &&
          !_.lowerCase(ev.extendedProps.activity).includes('astreinte') &&
          !_.lowerCase(ev.extendedProps.activity).includes('hno'),
      )
      .filter(
        (ev) =>
          moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) &&
          moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth),
      )
      .forEach((ev) => {
        const diffday = moment(ev.end, 'YYYY-MM-DD').diff(
          moment(ev.start, 'YYYY-MM-DD'),
          'days',
        );
        if (diffday === 0) {
          totalnb += Number(ev.extendedProps.nb);
        } else {
          totalnb += diffday * Number(ev.extendedProps.nb);
        }
      });

    return {
      nbDays: totalnb,
      status: cra.status,
      userId,
      userInfo: cra.userId,
      CRAinfo: cra,
      CRAConf: CraConf,
    };
  }

  // ✅ OPT: .lean() ajouté
  async getCurrentMonthNBDaysWorkedStatus(
    userId: string,
  ): Promise<any | undefined> {
    const startOfMonth = moment().startOf('month').format('YYYY-MM-DD');
    const endOfMonth = moment()
      .add(1, 'month')
      .startOf('month')
      .format('YYYY-MM-DD');

    const cra = await this.craModule
      .findOne({
        userId,
        status: 'validated',
        date: String(moment().format('YYYY-MM')),
      })
      .populate({ path: 'userId' })
      .lean();

    if (!cra) {
      return {
        nbDays: 0,
        status: 'CRA not found',
        userId,
        userInfo: null,
        CRAinfo: null,
        CRAConf: null,
      };
    }

    const CraConf = await this.craConfigService.findCraConfigByUserId(userId);
    let totalnb = 0;

    (cra?.listOfActivity as any[])
      .filter(
        (ev) =>
          ev.extendedProps.categorie === 'travail' &&
          !_.lowerCase(ev.extendedProps.activity).includes('astreinte') &&
          !_.lowerCase(ev.extendedProps.activity).includes('hno'),
      )
      .filter(
        (ev) =>
          moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) &&
          moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth),
      )
      .forEach((ev) => {
        const diffday = moment(ev.end, 'YYYY-MM-DD').diff(
          moment(ev.start, 'YYYY-MM-DD'),
          'days',
        );
        if (diffday === 0) {
          totalnb += Number(ev.extendedProps.nb);
        } else {
          totalnb += diffday * Number(ev.extendedProps.nb);
        }
      });

    return {
      nbDays: totalnb,
      status: cra.status,
      userId,
      userInfo: cra.userId,
      CRAinfo: cra,
      CRAConf: CraConf,
    };
  }

  // ─── PAYMENT ─────────────────────────────────────────────────────────────────

  // ✅ OPT: Promise.all sur les 3 appels DB indépendants (CRAData, vpData, payment)
  async addVps(
    cra: any,
    vpConfig: any,
    NFs: any,
    month: string,
  ): Promise<any | undefined | HttpException> {
    try {
      // ✅ 3 appels DB en parallèle
      const [CRAData, vpData, payment] = await Promise.all([
        this.getMonthNBDaysWorkedStatus((cra as unknown as PopulatedCra).userId._id.toString(), month),
        this.variableDePaieService.findVariableDePaieByUserIdAndMonth(
          (cra as unknown as PopulatedCra).userId._id.toString(),
          month,
        ),
        this.PaymentService.findMypayments((cra as unknown as PopulatedCra).userId._id.toString()),
      ]);

      const VpConfig = vpConfig.filter((el) =>
        new Types.ObjectId(el?.user?._id).equals((cra as unknown as PopulatedCra).userId._id.toString()),
      )[0];

      const NF = NFs.filter((el) =>
        new Types.ObjectId(el.userId).equals((cra as unknown as PopulatedCra).userId._id.toString()),
      );

      let totallistAutre = 0;
      let totalINDEMNITEKM = 0;
      if (!_.isEmpty(NF)) {
        const listINDEMNITEKM = NF?.filter((el) => el.type === 'INDEMNITEKM');
        const listAutre = NF?.filter((el) => el.type !== 'INDEMNITEKM');
        totallistAutre = _.sumBy(listAutre, (o: any) => Number(o.amount));
        totalINDEMNITEKM = _.sumBy(listINDEMNITEKM, (o: any) => Number(o.amount));
      }

      let comment = 'Conges List';
      if (CRAData?.status !== 'CRA not found') {
        const congee = CRAData?.CRAinfo?.listOfActivity.filter(
          (ev) => ev?.extendedProps?.categorie === 'conge',
        );
        if (!_.isEmpty(congee)) {
          congee.forEach((el: any) => {
            const diff = moment(el?.end, 'YYYY-MM-DD')
              .subtract(1, 'days')
              .diff(moment(el?.start, 'YYYY-MM-DD'), 'days');
            if (diff > 0) {
              comment = `${comment} \n . ${el?.title} : de ${el?.start} vers ${moment(el?.end, 'YYYY-MM-DD').subtract(1, 'days').format('YYYY-MM-DD')} (${diff} Jours) \n `;
            } else {
              comment = `${comment} \n . ${el?.title} : ${el?.start} (${el?.extendedProps.nb}) \n `;
            }
          });
        }
      }

      const hd = new (HolidayDefinition as any)('FR') as Holidays;
      const CONF: any = CRAData?.CRAConf;
      const CRAconf: any = CONF?.clientCompanyRef;
      let HNOUser = '0';
      let AstreintesUser = '0';

      let TJMperHr = Number(
        Number(CRAData?.userInfo?.purchasingTJM ?? 0) / Number(CRAconf?.coefTJM),
      );

      if (CRAconf) {
        const HNO: any = CRAData?.CRAinfo.listOfActivity.filter(
          (ev) =>
            ev.extendedProps.categorie.toUpperCase() === 'travail'.toUpperCase() &&
            ev.extendedProps.activity.toUpperCase() === 'HNO'.toUpperCase(),
        );
        const astreintes: any = CRAData?.CRAinfo.listOfActivity.filter(
          (ev) =>
            ev.extendedProps.categorie.toUpperCase() === 'travail'.toUpperCase() &&
            'Astreintes'.toUpperCase().includes(ev.extendedProps.activity.toUpperCase()),
        );
        const Tickets = Number(CRAData?.CRAinfo.totalTickets ?? '0');
        let PerTickets = 0.05;

        let lundi_Vendredi_jour = 0;
        let lundi_Vendredi_Nuit = 0;
        let samedi_jour = 0;
        let samedi_nuit = 0;
        let dimanche_jour = 0;
        let dimanche_nuit = 0;
        let jour_ferie = 0;
        let weekend_ferie = 0;
        let lundi_Vendredi_jour_Astreintes = 0;
        let lundi_Vendredi_Nuit_Astreintes = 0;
        let samedi_jour_Astreintes = 0;
        let samedi_nuit_Astreintes = 0;
        let dimanche_jour_Astreintes = 0;
        let dimanche_nuit_Astreintes = 0;
        let jour_ferie_Astreintes = 0;
        let weekend_ferie_Astreintes = 0;

        if (CRAconf?.caseOption === 'HNO' || CRAconf?.caseOption === 'Astreintes') {
          lundi_Vendredi_jour = Number(CRAconf?.caseHNO?.lundi_Vendredi_jour);
          lundi_Vendredi_Nuit = Number(CRAconf?.caseHNO?.lundi_Vendredi_Nuit);
          samedi_jour = Number(CRAconf?.caseHNO?.samedi_jour);
          samedi_nuit = Number(CRAconf?.caseHNO?.samedi_nuit);
          dimanche_jour = Number(CRAconf?.caseHNO?.dimanche_jour);
          dimanche_nuit = Number(CRAconf?.caseHNO?.dimanche_nuit);
          jour_ferie = Number(CRAconf?.caseHNO?.jour_ferie);
          weekend_ferie = Number(CRAconf?.caseHNO?.weekend_ferie);
          lundi_Vendredi_jour_Astreintes = Number(CRAconf?.caseAstreintes?.lundi_Vendredi_jour_Astreintes);
          lundi_Vendredi_Nuit_Astreintes = Number(CRAconf?.caseAstreintes?.lundi_Vendredi_Nuit_Astreintes);
          samedi_jour_Astreintes = Number(CRAconf?.caseAstreintes?.samedi_jour_Astreintes);
          samedi_nuit_Astreintes = Number(CRAconf?.caseAstreintes?.samedi_nuit_Astreintes);
          dimanche_jour_Astreintes = Number(CRAconf?.caseAstreintes?.dimanche_jour_Astreintes);
          dimanche_nuit_Astreintes = Number(CRAconf?.caseAstreintes?.dimanche_nuit_Astreintes);
          jour_ferie_Astreintes = Number(CRAconf?.caseAstreintes?.jour_ferie_Astreintes);
          weekend_ferie_Astreintes = Number(CRAconf?.caseAstreintes?.weekend_ferie_Astreintes);
        } else {
          PerTickets = Number(CRAconf?.caseTicketTJMPercentage);
        }

        let price = 0;
        let price_Astreintes = 0;

        if (HNO || Tickets !== 0 || astreintes) {
          if (Tickets === 0 && HNO && astreintes) {
            HNO.forEach((el) => {
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() !== 6 && moment(el.start, 'YYYY-MM-DD').weekday() !== 0) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour : lundi_Vendredi_Nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour : lundi_Vendredi_Nuit);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 6) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour : samedi_nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour : samedi_nuit);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 0) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour : dimanche_nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour : dimanche_nuit);
                }
              }
              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                const isWeekend = moment(el.start, 'YYYY-MM-DD').weekday() === 0 || moment(el.start, 'YYYY-MM-DD').weekday() === 6;
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (isWeekend ? weekend_ferie : jour_ferie) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(isWeekend ? weekend_ferie : jour_ferie);
                }
              }
            });

            if (CRAconf.typeDHAstreintes === 'D') {
              TJMperHr = Number(TJMperHr) * Number(CRAconf?.coefTJM);
            }

            astreintes.forEach((el: any) => {
              let nbAsst = 1;
              if (CRAconf.typeDHAstreintes !== 'D') {
                const duration = moment.duration(
                  moment(el.extendedProps.endTime, 'HH:mm').diff(
                    moment(el.extendedProps.startTime, 'HH:mm'),
                  ),
                );
                nbAsst = Math.abs(duration.asHours());
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() !== 6 && moment(el.start, 'YYYY-MM-DD').weekday() !== 0) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour_Astreintes : lundi_Vendredi_Nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? lundi_Vendredi_jour_Astreintes : lundi_Vendredi_Nuit_Astreintes);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 6) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour_Astreintes : samedi_nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? samedi_jour_Astreintes : samedi_nuit_Astreintes);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 0) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour_Astreintes : dimanche_nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? dimanche_jour_Astreintes : dimanche_nuit_Astreintes);
                }
              }
              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                const isWeekend = moment(el.start, 'YYYY-MM-DD').weekday() === 0 || moment(el.start, 'YYYY-MM-DD').weekday() === 6;
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (isWeekend ? weekend_ferie_Astreintes : jour_ferie_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(isWeekend ? weekend_ferie_Astreintes : jour_ferie_Astreintes);
                }
              }
            });
          } else {
            price = Number(Tickets) * (Number(PerTickets) * Number(CRAData?.userInfo?.factTJM));
          }

          HNOUser = price.toFixed(2);
          AstreintesUser = price_Astreintes.toFixed(2);
        }
      }

      let cooptation = 0;
      if (!_.isEmpty(payment)) {
        const dataByMonth = payment.filter(
          (el) =>
            moment(el.statusDate, 'YYYY-MM-DD').format('YYYY-MM') ===
              moment().format('YYYY-MM') && el.paymentStatus === 'Extracted',
        );
        cooptation = _.sumBy(dataByMonth, (val) => Number(val?.paymentAmount) ?? 0);
      }

      if (CRAData?.userInfo?.jobStatus === 'portage') {
        const vp = {
          user: (cra as unknown as PopulatedCra).userId._id.toString(),
          date: cra.date,
          status: 'init',
          TJM: { value: CRAData?.userInfo.profileData.TJM || '0', exportable: false },
          NBFact: { value: CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0', exportable: false },
          NBTra: { value: CRAData?.nbDays || '0', exportable: true },
          CA: { value: Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM) || '0', exportable: false },
          utilResDays: { value: CRAData?.CRAinfo?.usedperday ? CRAData?.CRAinfo?.usedperday : '0', exportable: false },
          utilRes: { value: CRAData?.CRAinfo?.usedamount ? CRAData?.CRAinfo?.usedamount : '0', exportable: false },
          fraisGestion: { value: VpConfig?.fraisGestion?.value || '0', exportable: false },
          wawashi: { value: VpConfig?.wawashi?.value, exportable: true },
          tauxCharge: { value: VpConfig?.tauxCharge?.value || '0', exportable: false },
          indemniteRepas: { value: VpConfig?.indemniteRepas?.value || '0', exportable: true },
          totalindemniteRepas: {
            value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0'))).toFixed(2)),
            exportable: true,
          },
          grandDeplacement: { value: Number(VpConfig?.grandDeplacement?.value || '0') * (CRAData?.userInfo?.jobType === 'fortait' ? 18 : Number(CRAData?.nbDays || '0')), exportable: true },
          passNavigo: { value: VpConfig?.passNavigo?.value || '0', exportable: true },
          indemnitesKilometriques: { value: totalINDEMNITEKM || '0', exportable: true },
          ticketscadeaux: { value: vpData?.ticketscadeaux?.value || '0', exportable: true },
          fraissurjustificatifs: { value: totallistAutre || '0', exportable: true },
          mutuelle: { value: VpConfig?.mutuelle?.value || '0', exportable: true },
          indemniteteletravail: { value: VpConfig?.indemniteteletravail?.value || '0', exportable: true },
          totaldesFrais: {
            value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0')).toFixed(2)),
            exportable: true,
          },
          cooptation: { value: cooptation || '0', exportable: true },
          Reservesuplementaire: {
            value: isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0',
            exportable: false,
          },
          SB: {
            value: Number(
              Number(
                (Number(Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM || '0') + (Number(HNOUser || '0') + Number(AstreintesUser || '0'))) +
                  (Number(CRAData?.CRAinfo?.usedamount || '0') - (Number(VpConfig?.fraisGestion?.value || '0') * Number(Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM || '0') + (Number(HNOUser || '0') + Number(AstreintesUser || '0')))) / 100) -
                  (Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0') + Number(isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0') + Number(VpConfig?.wawashi?.value ? vpData?.ticketscadeaux?.value || '0' : 0 || '0'))) /
                  Number(VpConfig?.tauxCharge?.value || '1'),
              ).toFixed(2),
            ),
            exportable: true,
          },
          congessanssoldes: { value: 0, exportable: true },
          congespayes: { value: 0, exportable: true },
          commentaires: { value: comment, exportable: true },
          HNO: { value: Number(HNOUser || '0') + Number(AstreintesUser || '0'), exportable: true },
        };
        return await this.variableDePaieService.addVariableDePaie(vp);
      } else if (CRAData?.userInfo?.jobStatus === 'CDI') {
        const vp = {
          user: (cra as unknown as PopulatedCra).userId._id.toString(),
          date: cra.date,
          status: 'init',
          TJM: { value: CRAData?.userInfo.profileData.TJM || '0', exportable: false },
          NBFact: { value: CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0', exportable: false },
          NBTra: { value: CRAData?.nbDays || '0', exportable: true },
          CA: { value: Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM) || '0', exportable: false },
          indemniteteletravail: { value: VpConfig?.indemniteteletravail?.value || '0', exportable: true },
          cooptation: { value: cooptation || '0', exportable: true },
          utilResDays: { value: CRAData?.CRAinfo?.usedperday ? CRAData?.CRAinfo?.usedperday : '0', exportable: false },
          utilRes: { value: CRAData?.CRAinfo?.usedamount ? CRAData?.CRAinfo?.usedamount : '0', exportable: false },
          fraisGestion: { value: VpConfig?.fraisGestion?.value || '0', exportable: false },
          tauxCharge: { value: VpConfig?.tauxCharge?.value || '0', exportable: false },
          wawashi: { value: VpConfig?.wawashi?.value, exportable: true },
          indemniteRepas: { value: VpConfig?.indemniteRepas?.value || '0', exportable: true },
          totalindemniteRepas: {
            value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0'))).toFixed(2)),
            exportable: true,
          },
          grandDeplacement: { value: Number(VpConfig?.grandDeplacement?.value || '0') * (CRAData?.userInfo?.jobType === 'fortait' ? 18 : Number(CRAData?.nbDays || '0')), exportable: true },
          passNavigo: { value: VpConfig?.passNavigo?.value || '0', exportable: true },
          indemnitesKilometriques: { value: totalINDEMNITEKM || '0', exportable: true },
          ticketscadeaux: { value: vpData?.ticketscadeaux?.value, exportable: true },
          fraissurjustificatifs: { value: totallistAutre || '0', exportable: true },
          mutuelle: { value: VpConfig?.mutuelle?.value || '0', exportable: true },
          totaldesFrais: {
            value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0')).toFixed(2)),
            exportable: true,
          },
          Reservesuplementaire: {
            value: isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0',
            exportable: false,
          },
          SB: { value: String(Number(VpConfig?.salairefixe.value || '0')), exportable: true },
          congessanssoldes: { value: 0, exportable: true },
          congespayes: { value: 0, exportable: true },
          commentaires: { value: comment, exportable: true },
          HNO: { value: Number(HNOUser || '0') + Number(AstreintesUser || '0'), exportable: true },
        };
        return await this.variableDePaieService.addVariableDePaie(vp);
      }
    } catch (err) {}
  }

  // ─── STATUS ──────────────────────────────────────────────────────────────────

  // ✅ OPT: 3 appels DB → 1 seul findByIdAndUpdate({ new:true })
  //         + Promise.all pour VP/BC/notification en cas de validation
  async updatecrastatus(
    id: string,
    status: string,
    description: string,
    BCid: string,
  ): Promise<any> {
    try {
      // ✅ Inclure requested:false directement si rejected (supprime un findByIdAndUpdate)
      const updatePayload: any = {
        status: status,
        description: description,
      };
      if (status === 'rejected') {
        updatePayload.requested = false;
      }

      // ✅ 1 seul appel DB au lieu de 3 (findById + findByIdAndUpdate + findById)
      const cra = await this.craModule
        .findByIdAndUpdate(id, updatePayload, { new: true })
        .populate([
          {
            path: 'userId',
            model: 'User',
            select: ['profileData', 'factTJM'],
            populate: [
              { path: 'offer', model: 'Offer' },
              { path: 'client', model: 'Company' },
            ],
          },
          { path: 'invoice' },
        ])
        .lean();

      if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);

      if (status === 'rejected') {
        await this.notificationService.addNotif((cra as unknown as PopulatedCra).userId._id.toString(), {
          avatarIcon: 'Calendar',
          color: 'light-info',
          avatarContent: '',
          type: 'CRA',
          link: '/pages/list-cra-user',
          img: '',
          title: 'Your CRA is Rejected',
          subtitle: 'Your CRA is Rejected',
        });
      } else {
        if (status === 'validated') {
          // ✅ Appels indépendants en parallèle
          const [vpConfig, NF] = await Promise.all([
            this.variableDePaieConfigService.findvariableDePaieConfig(),
            this.noteFraisService.findNoteFraisByMonthValid(cra?.date),
            this.BCService.updateBCworkingDays(BCid).catch(() => {}),
            this.userService.updateUserCRAPreviousRequest((cra as unknown as PopulatedCra).userId._id.toString(), false).catch(() => {}),
          ]);

          await this.addVps(cra, vpConfig, NF, cra?.date).catch(() => {});
        }

        await this.notificationService.addNotif((cra as unknown as PopulatedCra).userId._id.toString(), {
          avatarIcon: 'Calendar',
          color: 'light-info',
          avatarContent: '',
          type: 'CRA',
          link: '/pages/list-cra-user',
          img: '',
          title: 'Your CRA is Validated',
          subtitle: 'Your CRA is Validated',
        });
      }

      if (cra?.date) {
        this.eventEmitter.emit('dashboard.refresh', { month: cra.date });
      }

      return cra;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  // ✅ OPT: double findById+findByIdAndUpdate → findByIdAndUpdate({ new:true }) seul
  async updatecralinkInvoice(id: string, invoice: string): Promise<any> {
    const cra = await this.craModule.findByIdAndUpdate(
      id,
      { invoice },
      { new: true, lean: true },
    );
    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    return cra;
  }

  // ✅ OPT: findById + findByIdAndUpdate → findOneAndUpdate avec condition status
  async updateCRArequest(
    id: string,
    body: {
      descriptionCRA: string;
      usedamount: string;
      usedperday: string;
      addreservesupp: string;
      signature: string;
      totalTickets: string;
      craFileUrl: string;
    },
  ): Promise<any> {
    const cra = await this.craModule
      .findOneAndUpdate(
        { _id: id, status: { $ne: 'validated' } },
        {
          requested: true,
          requestedDate: moment().format('YYYY-MM-DD HH:mm:ss'),
          descriptionCRA: body.descriptionCRA,
          totalTickets: body.totalTickets,
          usedamount: body.usedamount,
          usedperday: body.usedperday,
          addreservesupp: body.addreservesupp,
          signature: body.signature,
          craFileUrl: body.craFileUrl,
          status: 'waitingtoactivate',
        },
        { new: true },
      )
      .populate({
        path: 'userId',
        model: 'User',
        select: ['profileData', 'name'],
      })
      .lean<any>();

    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);

    const craUser = cra?.userId;
    const userName = this.getUserDisplayName(craUser);

    const notifAdmin = {
      avatarIcon: 'Users',
      color: '',
      avatarContent: '',
      img: '',
      type: 'CRA',
      link: `/pages/list-cra?consultant=${encodeURIComponent(userName)}&month=${cra.date}`,
      title: `${userName} a soumis son CRA`,
      subtitle: `Nouveau CRA à valider`,
    };

    const adminList = await this.userService.findadminUser();
    await Promise.all(adminList.map((el: any) => this.notificationService.addNotif(el._id.toString(), notifAdmin)));

    return cra;
  }

  async updateCRAPreviousRequest(
    userId: string,
    val: boolean,
    status: string,
    month: string,
  ): Promise<any> {
    if (status === 'CRA NOT FOUND') {
      await this.craModule.create({
        description: '',
        descriptionCRA: '',
        requested: false,
        userId,
        listOfActivity: [],
        usedamount: '',
        usedperday: '',
        addreservesupp: '',
        signature: '',
        craFileUrl: '',
        invoice: null,
        totalTickets: '',
        date: month,
        status: 'init',
      });
    }
    const res = await this.userService.updateUserCRAPreviousRequest(userId, val);
    if (res) return res;
    else throw new HttpException('user not found', HttpStatus.NOT_FOUND);
  }

  // ✅ OPT: findById + findByIdAndUpdate → findOneAndUpdate avec condition status
  async updatecra(id: string, craDTO: craDTO): Promise<any> {
    const cra = await this.craModule.findOneAndUpdate(
      { _id: id, status: { $ne: 'validated' } },
      {
        status: craDTO.status,
        description: craDTO.description,
        totalTickets: craDTO?.totalTickets,
        userId: craDTO.userId,
        requested: craDTO.requested,
        date: craDTO.date,
        listOfActivity: craDTO.listOfActivity,
      },
      { new: true, lean: true },
    );
    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    return cra;
  }

  // ✅ OPT: double findById+findByIdAndUpdate → findByIdAndUpdate({ new:true }) seul
  async updatecraClient(id: string, craFileUrl: string): Promise<any> {
    const cra = await this.craModule.findByIdAndUpdate(
      id,
      { craFileUrl },
      { new: true, lean: true },
    );
    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    return cra;
  }

  // ─── CLIENT IP ───────────────────────────────────────────────────────────────

  getClientIp(req: Request): string {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.length) {
      return xff.split(',')[0].trim().replace(/^::ffff:/, '');
    }
    const xRealIp = req.headers['x-real-ip'];
    if (typeof xRealIp === 'string' && xRealIp.length) {
      return xRealIp.trim().replace(/^::ffff:/, '');
    }
    const ip =
      req.ip ||
      (req.socket?.remoteAddress ?? '') ||
      ((req.connection as any)?.remoteAddress ?? '');
    return String(ip).replace(/^::ffff:/, '');
  }

  // ✅ OPT: double findById+findByIdAndUpdate → findByIdAndUpdate({ new:true }) seul
  async updateSatusClient(
    id: string,
    status: string,
    clientSignature: string,
    ipAddressClient: string,
  ): Promise<any> {
    const cra = await this.craModule.findByIdAndUpdate(
      id,
      {
        clientSignature,
        clientStatus: status,
        clientSignatureData: moment().format('MMMM Do, YYYY, h:mm:ss a'),
        ipAddressClient,
      },
      { new: true, lean: true },
    );
    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    return cra;
  }

  // ─── FIND ─────────────────────────────────────────────────────────────────────

  // ✅ OPT: .lean() ajouté
  async findCRAByUserId(
    userId: string,
    month: string,
  ): Promise<cra | undefined> {
    const cra = await this.craModule
      .findOne({ userId, date: month })
      .lean();
    if (!cra) throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    return cra as any;
  }

  // .lean() déjà présent — ajout du cast correct
  async findCRAByUserIdAndMonth(
    userId: string,
    month: string,
  ): Promise<cra[] | undefined> {
    const cras = await this.craModule
      .find({
        userId,
        date: { $regex: `${month ?? ''}.*`, $options: 'i' },
      })
      .populate([
        {
          path: 'userId',
          select: ['profileData', 'factTJM', 'nameOperationnelContact'],
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company', match: { _id: { $exists: true } } },
            { path: 'structure', model: 'Company', match: { _id: { $exists: true } } },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cras || cras.length === 0) {
      throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    }

    return cras.map((cra) => {
      let travail = 0;
      let conge = 0;
      const startOfMonth = moment(cra.date, 'YYYY-MM-DD').startOf('month').format('YYYY-MM-DD');
      const endOfMonth = moment(cra.date, 'YYYY-MM-DD').add(1, 'month').startOf('month').format('YYYY-MM-DD');

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'travail' && !_.lowerCase(ev.extendedProps.activity).includes('astreinte') && !_.lowerCase(ev.extendedProps.activity).includes('hno'))
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) travail += Number(ev.extendedProps.nb);
          else travail += Number(diffday) * Number(ev.extendedProps.nb);
        });

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'conge')
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) conge += Number(ev.extendedProps.nb);
          else conge += diffday * Number(ev.extendedProps.nb);
        });

      return { ...cra, travail, conge, monthName: moment(cra.date, 'YYYY-MM').format('MMMM') };
    }) as any;
  }

  // ✅ OPT: .lean() ajouté
  async findCRABySuppIdAndMonth(
    userId: string,
    month: string,
  ): Promise<cra[] | undefined> {
    const cra = await this.craModule
      .find({ date: { $regex: `${month ?? ''}.*`, $options: 'i' } })
      .populate([
        {
          path: 'userId',
          select: ['profileData', 'factTJM'],
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
            { path: 'structure', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra || cra.length === 0) {
      throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    }

    if (mongoose.isValidObjectId(userId)) {
      return cra.filter((el: any) =>
        new Types.ObjectId(userId).equals(el?.userId?.structure?._id),
      ) as any;
    }
    return [];
  }

  async incrementCRARelanceByUserId(
    userId: string,
    month: string,
  ): Promise<cra | undefined> {
    const cra = await this.craModule.findOneAndUpdate(
      { userId, date: month },
      { $inc: { numberOfRelance: 1 } },
      { new: true, lean: true },
    );

    if (!cra) {
      return await this.craModule.create({
        date: month,
        status: 'init',
        userId,
        numberOfRelance: 1,
      });
    }
    return cra as any;
  }

  // ✅ OPT: .lean() ajouté
  async findNbDaysCRAByUserId(userId: string): Promise<any | undefined> {
    const cras = await this.craModule
      .find({ userId, status: 'validated' })
      .populate([
        { path: 'userId', model: 'User', populate: [{ path: 'client', model: 'Company' }] },
      ])
      .lean();

    if (!cras || cras.length === 0) {
      throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    }

    let travail = 0;
    let conge = 0;
    const MonthList = [];

    cras.forEach((cra) => {
      let congeeMonth = 0;
      let travailMonth = 0;
      const startOfMonth = moment(cra.date, 'YYYY-MM-DD').startOf('month').format('YYYY-MM-DD');
      const endOfMonth = moment(cra.date, 'YYYY-MM-DD').add(1, 'month').startOf('month').format('YYYY-MM-DD');

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'travail' && !_.lowerCase(ev.extendedProps.activity).includes('astreinte') && !_.lowerCase(ev.extendedProps.activity).includes('hno'))
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) { travail += Number(ev.extendedProps.nb); travailMonth += Number(ev.extendedProps.nb); }
          else { travail += diffday * Number(ev.extendedProps.nb); travailMonth += diffday * Number(ev.extendedProps.nb); }
        });

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'conge')
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) { conge += Number(ev.extendedProps.nb); congeeMonth += Number(ev.extendedProps.nb); }
          else { conge += diffday * Number(ev.extendedProps.nb); congeeMonth += diffday * Number(ev.extendedProps.nb); }
        });

      MonthList.push({ month: moment(cra.date, 'YYYY-MM').format('MMMM'), conge: congeeMonth, travail: travailMonth });
    });

    return { NbCra: cras?.length, user: cras[0]?.userId, conge, MonthList, travail };
  }

  // ✅ OPT: .lean() ajouté
  async findNbDaysCRAByUserIdCompRes(
    userId: string,
    year: string,
  ): Promise<any | undefined> {
    const cras = await this.craModule
      .find({ date: { $regex: `${year ?? ''}.*`, $options: 'i' }, userId, status: 'validated' })
      .populate([
        { path: 'userId', model: 'User', populate: [{ path: 'client', model: 'Company' }] },
      ])
      .lean();

    if (!cras || cras.length === 0) {
      throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    }

    let travail = 0;
    let conge = 0;
    const MonthList = [];

    cras.forEach((cra) => {
      let congeeMonth = 0;
      let travailMonth = 0;
      const startOfMonth = moment(cra.date, 'YYYY-MM-DD').startOf('month').format('YYYY-MM-DD');
      const endOfMonth = moment(cra.date, 'YYYY-MM-DD').add(1, 'month').startOf('month').format('YYYY-MM-DD');

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'travail' && !_.lowerCase(ev.extendedProps.activity).includes('astreinte') && !_.lowerCase(ev.extendedProps.activity).includes('hno'))
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) { travail += Number(ev.extendedProps.nb); travailMonth += Number(ev.extendedProps.nb); }
          else { travail += diffday * Number(ev.extendedProps.nb); travailMonth += diffday * Number(ev.extendedProps.nb); }
        });

      (cra?.listOfActivity as any[])
        .filter((ev) => ev.extendedProps.categorie === 'conge')
        .filter((ev) => moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) && moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth))
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) { conge += Number(ev.extendedProps.nb); congeeMonth += Number(ev.extendedProps.nb); }
          else { conge += diffday * Number(ev.extendedProps.nb); congeeMonth += diffday * Number(ev.extendedProps.nb); }
        });

      MonthList.push({ month: moment(cra.date, 'YYYY-MM').format('MMMM'), conge: congeeMonth, travail: travailMonth });
    });

    return { NbCra: cras?.length, user: cras[0]?.userId, conge, MonthList, travail };
  }

  // ✅ OPT: .lean() ajouté + correction bug format YYYY-MM-DD → YYYY-MM
  async getCurrentMonthNBDaysWorkedStatusByMonth(
    userId: string,
    month: string,
  ): Promise<any | undefined> {
    try {
      const startOfMonth = moment(month, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
      // ✅ BUG FIX: était moment(month, 'YYYY-MM-DD') → corrigé en moment(month, 'YYYY-MM')
      const endOfMonth = moment(month, 'YYYY-MM')
        .add(1, 'month')
        .startOf('month')
        .format('YYYY-MM-DD');

      const cra = await this.craModule
        .findOne({ userId, date: String(moment(month, 'YYYY-MM').format('YYYY-MM')) })
        .populate({ path: 'userId' })
        .lean();

      if (!cra) {
        return {
          nbDays: 0,
          status: 'CRA not found',
          userId,
          userInfo: null,
          CRAinfo: null,
          CRAConf: null,
          numberOfRelance: 0,
        };
      }

      const CraConf = await this.craConfigService.findCraConfigByUserId(userId);
      let totalnb = 0;

      (cra?.listOfActivity as any[])
        .filter(
          (ev) =>
            ev.extendedProps.categorie.toUpperCase() === 'travail'.toUpperCase() &&
            ev.extendedProps.activity.toUpperCase() !== 'HNO'.toUpperCase(),
        )
        .filter(
          (ev) =>
            moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) &&
            moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth),
        )
        .forEach((ev) => {
          const diffday = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
          if (diffday === 0) totalnb += Number(ev.extendedProps.nb);
          else totalnb += diffday * Number(ev.extendedProps.nb);
        });

      return {
        nbDays: totalnb,
        status: cra.status,
        userId,
        userInfo: cra.userId,
        CRAinfo: cra,
        CRAConf: CraConf,
        numberOfRelance: (cra as any)?.numberOfRelance,
      };
    } catch (err) {
    }
  }

  // ✅ OPT: .lean() ajouté
  async findAllCRA(): Promise<cra[] | undefined> {
    const cra = await this.craModule
      .find({ requested: true })
      .populate([
        {
          path: 'userId',
          select: ['profileData', 'factTJM'],
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra || cra.length === 0) {
      throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
    }
    return cra as any;
  }

  // ✅ OPT: .lean() ajouté
  async findNotReqCRAs(month: string): Promise<cra[] | undefined> {
    const [UserList, cra] = await Promise.all([
      this.userService.findUserRole('member'),
      this.craModule
        .find({
          date: String(moment(month, 'YYYY-MM').format('YYYY-MM')),
          status: 'waitingtoactivate',
        })
        .populate([
          {
            path: 'userId',
            select: 'profileData',
            populate: [
              { path: 'offer', model: 'Offer' },
              { path: 'client', model: 'Company' },
            ],
          },
          { path: 'invoice' },
        ])
        .lean(),
    ]);

    const allEmails = UserList.map((el: any) => el.profileData.userAbout.email);

    if (!cra || cra.length === 0) {
      return allEmails as any;
    }

    const craEmails = (cra as any[]).map((el: any) => el.userId.profileData.userAbout.email);
    return _.difference(allEmails, craEmails) as any;
  }

  // ✅ OPT: .lean() ajouté
  async findAllCRAByUserId(userId: string): Promise<cra[] | undefined> {
    const cra = await this.craModule
      .find({ userId })
      .populate([
        { path: 'userId', model: 'User', select: ['profileData.header', 'profileData.userAbout'] },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra || cra.length === 0) {
      throw new HttpException('No CRA is Found ', HttpStatus.NOT_FOUND);
    }
    return cra as any;
  }

  // ✅ OPT: .lean() sur findById + findByIdAndUpdate en une seule passe conditionnelle
  async deleteCRA(id: string): Promise<cra | undefined | HttpException> {
    const existcra = await this.craModule.findById(id).lean();
    if (!existcra) throw new HttpException('CRA Not Found ', HttpStatus.NOT_FOUND);
    if (existcra.status === 'validated') {
      return new HttpException('cra is validated', HttpStatus.FORBIDDEN);
    }
    const cra = await this.craModule.findByIdAndUpdate(
      id,
      { listOfActivity: [] },
      { new: true, lean: true },
    );
    return cra as any;
  }

  // ─── VP UPDATE ────────────────────────────────────────────────────────────────

  // ✅ OPT: .lean() ajouté + vpConfig et NF récupérés en parallèle
  async UpdateAllVp(month: string): Promise<any | undefined | HttpException> {
    const objectFilter = {
      date: { $regex: `${month ?? ''}.*`, $options: 'i' },
      status: 'validated',
    };

    const validCRA = await this.craModule
      .find(objectFilter)
      .populate([
        {
          path: 'userId',
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!validCRA || validCRA.length === 0) {
      throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    }

    // ✅ vpConfig et NF en parallèle
    const [vpConfig, NF] = await Promise.all([
      this.variableDePaieConfigService.findvariableDePaieConfig(),
      this.noteFraisService.findNoteFraisByMonthValid(month),
    ]);

    const result = await Promise.all(
      (validCRA as any[]).map((craData) => this.addVps(craData, vpConfig, NF, month)),
    );
    return result;
  }

  // ✅ OPT: .lean() ajouté + appels DB parallélisés (CRAData, vpData, VpConfig, NF)
  async UpdateVpByUser(
    userId: string,
    month: string,
  ): Promise<any | undefined | HttpException> {
    const objectFilter = {
      date: { $regex: `${month ?? ''}.*`, $options: 'i' },
      status: 'validated',
      userId,
    };

    const cra: any = await this.craModule
      .findOne(objectFilter)
      .populate([
        {
          path: 'userId',
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!cra) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);

    try {
      // ✅ 4 appels DB indépendants en parallèle
      const [CRAData, vpData, VpConfig, NF] = await Promise.all([
        this.getMonthNBDaysWorkedStatus((cra as unknown as PopulatedCra).userId._id.toString(), month),
        this.variableDePaieService.findVariableDePaieByUserIdAndMonth((cra as unknown as PopulatedCra).userId._id.toString(), month),
        this.variableDePaieConfigService.findvariableDePaieConfigByUserId((cra as unknown as PopulatedCra).userId._id.toString()),
        this.noteFraisService.findNoteFraisByUserAndMonthValid((cra as unknown as PopulatedCra).userId._id.toString(), cra.date),
      ]);

      let totallistAutre = 0;
      let totalINDEMNITEKM = 0;
      if (!_.isEmpty(NF)) {
        totallistAutre = _.sumBy(NF.filter((el) => el.type !== 'INDEMNITEKM'), (o: any) => Number(o.amount));
        totalINDEMNITEKM = _.sumBy(NF.filter((el) => el.type === 'INDEMNITEKM'), (o: any) => Number(o.amount));
      }

      let comment = 'Conges List';
      if (CRAData.status !== 'CRA not found') {
        const congee = CRAData?.CRAinfo?.listOfActivity.filter(
          (ev) => ev?.extendedProps?.categorie === 'conge',
        );
        if (!_.isEmpty(congee)) {
          congee.forEach((el: any) => {
            const diff = moment(el?.end, 'YYYY-MM-DD').subtract(1, 'days').diff(moment(el?.start, 'YYYY-MM-DD'), 'days');
            if (diff > 0) {
              comment = `${comment} \n . ${el?.title} : de ${el?.start} vers ${moment(el?.end, 'YYYY-MM-DD').subtract(1, 'days').format('YYYY-MM-DD')} (${diff} Jours) \n `;
            } else {
              comment = `${comment} \n . ${el?.title} : ${el?.start} (${el?.extendedProps.nb}) \n `;
            }
          });
        }
      }

      const hd = new (HolidayDefinition as any)('FR') as Holidays;
      const CONF: any = CRAData?.CRAConf;
      const CRAconf: any = CONF?.clientCompanyRef;
      let HNOUser = '0';
      let AstreintesUser = '0';
      let TJMperHr = Number(Number(CRAData?.userInfo?.purchasingTJM ?? 0) / Number(CRAconf?.coefTJM));

      if (CRAconf) {
        const HNO: any = CRAData?.CRAinfo.listOfActivity.filter(
          (ev) => ev.extendedProps.categorie.toUpperCase() === 'travail'.toUpperCase() && ev.extendedProps.activity.toUpperCase() === 'HNO'.toUpperCase(),
        );
        const astreintes: any = CRAData?.CRAinfo.listOfActivity.filter(
          (ev) => ev.extendedProps.categorie.toUpperCase() === 'travail'.toUpperCase() && 'Astreintes'.toUpperCase().includes(ev.extendedProps.activity.toUpperCase()),
        );
        const Tickets = Number(CRAData?.CRAinfo.totalTickets ?? '0');
        let PerTickets = 0.05;

        let lundi_Vendredi_jour = 0, lundi_Vendredi_Nuit = 0, samedi_jour = 0, samedi_nuit = 0;
        let dimanche_jour = 0, dimanche_nuit = 0, jour_ferie = 0, weekend_ferie = 0;
        let lundi_Vendredi_jour_Astreintes = 0, lundi_Vendredi_Nuit_Astreintes = 0;
        let samedi_jour_Astreintes = 0, samedi_nuit_Astreintes = 0;
        let dimanche_jour_Astreintes = 0, dimanche_nuit_Astreintes = 0;
        let jour_ferie_Astreintes = 0, weekend_ferie_Astreintes = 0;

        if (CRAconf?.caseOption === 'HNO' || CRAconf?.caseOption === 'Astreintes') {
          lundi_Vendredi_jour = Number(CRAconf?.caseHNO?.lundi_Vendredi_jour);
          lundi_Vendredi_Nuit = Number(CRAconf?.caseHNO?.lundi_Vendredi_Nuit);
          samedi_jour = Number(CRAconf?.caseHNO?.samedi_jour);
          samedi_nuit = Number(CRAconf?.caseHNO?.samedi_nuit);
          dimanche_jour = Number(CRAconf?.caseHNO?.dimanche_jour);
          dimanche_nuit = Number(CRAconf?.caseHNO?.dimanche_nuit);
          jour_ferie = Number(CRAconf?.caseHNO?.jour_ferie);
          weekend_ferie = Number(CRAconf?.caseHNO?.weekend_ferie);
          lundi_Vendredi_jour_Astreintes = Number(CRAconf?.caseAstreintes?.lundi_Vendredi_jour_Astreintes);
          lundi_Vendredi_Nuit_Astreintes = Number(CRAconf?.caseAstreintes?.lundi_Vendredi_Nuit_Astreintes);
          samedi_jour_Astreintes = Number(CRAconf?.caseAstreintes?.samedi_jour_Astreintes);
          samedi_nuit_Astreintes = Number(CRAconf?.caseAstreintes?.samedi_nuit_Astreintes);
          dimanche_jour_Astreintes = Number(CRAconf?.caseAstreintes?.dimanche_jour_Astreintes);
          dimanche_nuit_Astreintes = Number(CRAconf?.caseAstreintes?.dimanche_nuit_Astreintes);
          jour_ferie_Astreintes = Number(CRAconf?.caseAstreintes?.jour_ferie_Astreintes);
          weekend_ferie_Astreintes = Number(CRAconf?.caseAstreintes?.weekend_ferie_Astreintes);
        } else {
          PerTickets = Number(CRAconf?.caseTicketTJMPercentage);
        }

        let price = 0;
        let price_Astreintes = 0;

        if (HNO || Tickets !== 0 || astreintes) {
          if (Tickets === 0 && HNO && astreintes) {
            HNO.forEach((el) => {
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() !== 6 && moment(el.start, 'YYYY-MM-DD').weekday() !== 0) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour : lundi_Vendredi_Nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour : lundi_Vendredi_Nuit);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 6) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour : samedi_nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour : samedi_nuit);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 0) {
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour : dimanche_nuit) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour : dimanche_nuit);
                }
              }
              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                const isWeekend = moment(el.start, 'YYYY-MM-DD').weekday() === 0 || moment(el.start, 'YYYY-MM-DD').weekday() === 6;
                if (CRAconf?.typeHNO.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price += Number(el.extendedProps.HNO) * (isWeekend ? weekend_ferie : jour_ferie) / 100 * TJMperHr;
                } else {
                  price += Number(el.extendedProps.HNO) * Number(isWeekend ? weekend_ferie : jour_ferie);
                }
              }
            });

            if (CRAconf.typeDHAstreintes === 'D') {
              TJMperHr = Number(TJMperHr) * Number(CRAconf?.coefTJM);
            }

            astreintes.forEach((el: any) => {
              let nbAsst = 1;
              if (CRAconf.typeDHAstreintes !== 'D') {
                const duration = moment.duration(moment(el.extendedProps.endTime, 'HH:mm').diff(moment(el.extendedProps.startTime, 'HH:mm')));
                nbAsst = Math.abs(duration.asHours());
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() !== 6 && moment(el.start, 'YYYY-MM-DD').weekday() !== 0) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? lundi_Vendredi_jour_Astreintes : lundi_Vendredi_Nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? lundi_Vendredi_jour_Astreintes : lundi_Vendredi_Nuit_Astreintes);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 6) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? samedi_jour_Astreintes : samedi_nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? samedi_jour_Astreintes : samedi_nuit_Astreintes);
                }
              }
              if (!hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) && moment(el.start, 'YYYY-MM-DD').weekday() === 0) {
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase() ? dimanche_jour_Astreintes : dimanche_nuit_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(el?.extendedProps?.DN === 'DAY' ? dimanche_jour_Astreintes : dimanche_nuit_Astreintes);
                }
              }
              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                const isWeekend = moment(el.start, 'YYYY-MM-DD').weekday() === 0 || moment(el.start, 'YYYY-MM-DD').weekday() === 6;
                if (CRAconf?.typeAstreintes.toUpperCase() === 'pourcentage'.toUpperCase()) {
                  price_Astreintes += Number(nbAsst) * (isWeekend ? weekend_ferie_Astreintes : jour_ferie_Astreintes) / 100 * TJMperHr;
                } else {
                  price_Astreintes += Number(nbAsst) * Number(isWeekend ? weekend_ferie_Astreintes : jour_ferie_Astreintes);
                }
              }
            });
          } else {
            price = Number(Tickets) * (Number(PerTickets) * Number(CRAData?.userInfo?.factTJM));
          }
          HNOUser = price.toFixed(2);
          AstreintesUser = price_Astreintes.toFixed(2);
        }
      }

      const payment = await this.PaymentService.findMypayments((cra as unknown as PopulatedCra).userId._id.toString());
      let cooptation = 0;
      if (!_.isEmpty(payment)) {
        const dataByMonth = payment.filter(
          (el) => moment(el.statusDate, 'YYYY-MM-DD').format('YYYY-MM') === moment().format('YYYY-MM') && el.paymentStatus === 'Extracted',
        );
        cooptation = _.sumBy(dataByMonth, (val) => Number(val?.paymentAmount) ?? 0);
      }

      if (CRAData?.userInfo?.jobStatus === 'portage') {
        return {
          user: CRAData?.userInfo,
          date: cra.date,
          status: 'init',
          TJM: { value: CRAData?.userInfo.profileData.TJM || '0', exportable: false },
          NBFact: { value: CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0', exportable: false },
          NBTra: { value: CRAData?.nbDays || '0', exportable: true },
          CA: { value: Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM) || '0', exportable: false },
          utilResDays: { value: CRAData?.CRAinfo?.usedperday || '0', exportable: false },
          utilRes: { value: CRAData?.CRAinfo?.usedamount || '0', exportable: false },
          fraisGestion: { value: VpConfig?.fraisGestion?.value || '0', exportable: false },
          tauxCharge: { value: VpConfig?.tauxCharge?.value || '0', exportable: false },
          indemniteRepas: { value: VpConfig?.indemniteRepas?.value || '0', exportable: true },
          wawashi: { value: VpConfig?.wawashi?.value, exportable: true },
          totalindemniteRepas: { value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0'))).toFixed(2)), exportable: true },
          grandDeplacement: { value: Number(VpConfig?.grandDeplacement?.value || '0') * (CRAData?.userInfo?.jobType === 'fortait' ? 18 : Number(CRAData?.nbDays || '0')), exportable: true },
          passNavigo: { value: VpConfig?.passNavigo?.value || '0', exportable: true },
          indemnitesKilometriques: { value: totalINDEMNITEKM || '0', exportable: true },
          ticketscadeaux: { value: vpData?.ticketscadeaux?.value, exportable: true },
          fraissurjustificatifs: { value: totallistAutre || '0', exportable: true },
          mutuelle: { value: VpConfig?.mutuelle?.value || '0', exportable: true },
          indemniteteletravail: { value: VpConfig?.indemniteteletravail?.value || '0', exportable: true },
          totaldesFrais: { value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0')).toFixed(2)), exportable: true },
          cooptation: { value: cooptation || '0', exportable: true },
          Reservesuplementaire: { value: isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0', exportable: false },
          SB: {
            value: String(Number(Number((Number(Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM || '0') + (Number(HNOUser || '0') + Number(AstreintesUser || '0') + Number(cooptation))) + (Number(CRAData?.CRAinfo?.usedamount || '0') - (Number(VpConfig?.fraisGestion?.value || '0') * Number(Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM || '0') + (Number(HNOUser || '0') + Number(AstreintesUser || '0') + Number(cooptation)))) / 100) - (Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0') + Number(isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0') + Number(VpConfig?.wawashi?.value ? vpData?.ticketscadeaux?.value : 0 || '0'))) / Number(VpConfig?.tauxCharge?.value || '1')).toFixed(2))),
            exportable: true,
          },
          congessanssoldes: { value: 0, exportable: true },
          congespayes: { value: 0, exportable: true },
          commentaires: { value: comment || '0', exportable: true },
          HNO: { value: Number(HNOUser || '0') + Number(AstreintesUser || '0'), exportable: true },
        };
      } else if (CRAData?.userInfo?.jobStatus === 'CDI') {
        return {
          user: CRAData?.userInfo,
          date: cra.date,
          status: 'init',
          TJM: { value: CRAData?.userInfo.profileData.TJM || '0', exportable: false },
          NBFact: { value: CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0', exportable: false },
          NBTra: { value: CRAData?.nbDays || '0', exportable: true },
          CA: { value: Number(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0') * Number(CRAData?.userInfo.profileData.TJM) || '0', exportable: false },
          indemniteteletravail: { value: VpConfig?.indemniteteletravail?.value || '0', exportable: true },
          cooptation: { value: cooptation || '0', exportable: true },
          utilResDays: { value: CRAData?.CRAinfo?.usedperday || '0', exportable: false },
          utilRes: { value: CRAData?.CRAinfo?.usedamount || '0', exportable: false },
          wawashi: { value: VpConfig?.wawashi?.value, exportable: true },
          fraisGestion: { value: VpConfig?.fraisGestion?.value || '0', exportable: false },
          tauxCharge: { value: VpConfig?.tauxCharge?.value || '0', exportable: false },
          indemniteRepas: { value: VpConfig?.indemniteRepas?.value || '0', exportable: true },
          totalindemniteRepas: { value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.nbDays || '0'))).toFixed(2)), exportable: true },
          grandDeplacement: { value: Number(VpConfig?.grandDeplacement?.value || '0') * (CRAData?.userInfo?.jobType === 'fortait' ? 18 : Number(CRAData?.nbDays || '0')), exportable: true },
          passNavigo: { value: VpConfig?.passNavigo?.value || '0', exportable: true },
          indemnitesKilometriques: { value: totalINDEMNITEKM || '0', exportable: true },
          ticketscadeaux: { value: vpData?.ticketscadeaux?.value, exportable: true },
          fraissurjustificatifs: { value: totallistAutre || '0', exportable: true },
          mutuelle: { value: VpConfig?.mutuelle?.value || '0', exportable: true },
          totaldesFrais: { value: String(Number(Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(CRAData?.userInfo?.jobType === 'fortait' ? 18 : CRAData?.nbDays || '0')) + Number(VpConfig?.grandDeplacement?.value || '0') + Number(VpConfig?.passNavigo?.value || '0') + Number(VpConfig?.indemniteteletravail?.value || '0') + Number(totalINDEMNITEKM || '0') + Number(totallistAutre || '0')).toFixed(2)), exportable: true },
          Reservesuplementaire: { value: isNaN(CRAData?.CRAinfo?.addreservesupp) ? '0' : CRAData?.CRAinfo?.addreservesupp || '0', exportable: false },
          SB: { value: String(Number(VpConfig?.salairefixe.value || '0')), exportable: true },
          congessanssoldes: { value: 0, exportable: true },
          congespayes: { value: 0, exportable: true },
          commentaires: { value: comment, exportable: true },
          HNO: { value: Number(HNOUser || '0') + Number(AstreintesUser || '0'), exportable: true },
        };
      }
    } catch (err) {
      throw new HttpException('VP CRA ERROR', HttpStatus.NOT_FOUND);
    }
  }

  async findCompteResUserLatest(mat: string): Promise<any | undefined> {
    return this.CompteResModel.findOne({ matricule: mat }, {}, { sort: { month: -1 } }).lean();
  }

  async getdataSimul(
    userId: string,
    nbdays: string,
    month: string,
    amountToSave: string,
    amountToWithdraw: string,
  ): Promise<any | undefined | HttpException> {
    const user: any = await this.userService.getUserById(userId);

    if (!user) throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);

    try {
      // ✅ Appels indépendants en parallèle
      const [VpConfig, NF, SMIC, Compres] = await Promise.all([
        this.variableDePaieConfigService.findvariableDePaieConfigByUserId(userId),
        this.noteFraisService.findNoteFraisByUserAndMonth(userId, month),
        this.GlobalVarService.findglobalVarBymodule('CRA'),
        this.findCompteResUserLatest(userId),
      ]);

      let totallistAutre = 0;
      let totalINDEMNITEKM = 0;
      if (!_.isEmpty(NF)) {
        totallistAutre = _.sumBy(NF.filter((el) => el.type !== 'INDEMNITEKM' && el.status !== 'rejected'), (o: any) => Number(o.amount));
        totalINDEMNITEKM = _.sumBy(NF.filter((el) => el.type === 'INDEMNITEKM' && el.status !== 'rejected'), (o: any) => Number(o.amount));
      }

      const totalfrais = Number(
        Number(VpConfig?.indemniteRepas?.value || '0') * Number(Math.floor(Number(nbdays))) +
          Number(VpConfig?.grandDeplacement?.value || '0') +
          Number(VpConfig?.passNavigo?.value || '0') +
          Number(VpConfig?.indemniteteletravail?.value || '0') +
          Number(totalINDEMNITEKM || '0') +
          Number(totallistAutre || '0'),
      ).toFixed(2);

      const totalFact = Number(nbdays) * Number(user.purchasingTJM || '0');
      const fraisGestion = (Number(VpConfig?.fraisGestion?.value || '0') / 100) * totalFact;

      const SB = Number(
        Number(
          (Number(Number(nbdays) * Number(user.purchasingTJM || '0')) -
            (Number(VpConfig?.fraisGestion?.value || '0') * Number(Number(nbdays) * Number(user.purchasingTJM || '0'))) / 100 -
            Number(totalfrais) -
            Number(amountToSave) +
            Number(amountToWithdraw)) /
            Number(VpConfig?.tauxCharge?.value || '1'),
        ).toFixed(2),
      );

      let percentageSMIC = 45;
      if ((SMIC?.variables[1]?.value).toLowerCase() === 'true') {
        percentageSMIC = SB > 2.5 * Number(SMIC?.variables[0]?.value ?? 0) ? 45 : 38;
      }

      return {
        SB,
        totalfrais: Number(totalfrais),
        totalFact: Number(totalFact),
        fraisGestion: Number(fraisGestion),
        percentageSMIC,
        DESoldeDispUtil: Number(Compres?.DESoldeDispUtil ?? 0),
        tauxCharge: VpConfig?.tauxCharge?.value,
      };
    } catch (err) {
      throw new HttpException('VP CRA ERROR', HttpStatus.NOT_FOUND);
    }
  }

  // ✅ OPT: .lean() ajouté + vpConfig et NF en parallèle
  async UpdateVpDataByUserId(
    month: string,
    userId: string,
  ): Promise<any | undefined | HttpException> {
    const objectFilter = {
      date: { $regex: `${month ?? ''}.*`, $options: 'i' },
      userId,
      status: 'validated',
    };

    const validCRA = await this.craModule
      .find(objectFilter)
      .populate([
        {
          path: 'userId',
          populate: [
            { path: 'offer', model: 'Offer' },
            { path: 'client', model: 'Company' },
          ],
        },
        { path: 'invoice' },
      ])
      .lean();

    if (!validCRA || validCRA.length === 0) {
      throw new HttpException('CRA Not exist', HttpStatus.NOT_FOUND);
    }

    // ✅ vpConfig et NF en parallèle
    const [vpConfig, NF] = await Promise.all([
      this.variableDePaieConfigService.findvariableDePaieConfig(),
      this.noteFraisService.findNoteFraisByMonthValid(month),
    ]);

    const result = await Promise.all(
      (validCRA as any[]).map((craData) => this.addVps(craData, vpConfig, NF, month)),
    );
    return result;
  }

  // ─── WORKING DAYS ─────────────────────────────────────────────────────────────

  getWorkingDaysFR(
    dateStart: string,
    dateEnd: string,
    opts: WorkdaysOptions = {},
  ) {
    const {
      type = 'ouvre',
      holidayTypes = ['public', 'weekend'],
      state,
      region,
      includeEnd = true,
      returnDates = false,
    } = opts;

    const start = parseYMD(dateStart);
    const end = parseYMD(dateEnd);

    const hd = new (HolidayDefinition as any)('FR') as Holidays;
    hd.init('FR', state, region);

    const days: string[] = [];
    const holidaysHit: Array<{ date: string; name: string; type: string }> = [];

    let cur = start;
    const stop = includeEnd ? end : addDays(end, -1);

    while (cur.getTime() <= stop.getTime()) {
      const day = cur.getUTCDay();
      const isWeekendBlocked =
        type === 'ouvre' ? day === 0 || day === 6 : day === 0;

      if (!isWeekendBlocked) {
        const h = hd.isHoliday(cur);
        const hList = Array.isArray(h) ? h : h ? [h] : [];
        const blockingHoliday = hList.find((x: any) => holidayTypes.includes(x?.type));

        if (!blockingHoliday) {
          if (returnDates) days.push(formatYMD(cur));
        } else {
          holidaysHit.push({ date: formatYMD(cur), name: blockingHoliday.name, type: blockingHoliday.type });
        }
      }
      cur = addDays(cur, 1);
    }

    const count = returnDates
      ? days.length
      : this.countOnly(start, stop, hd, type, holidayTypes);

    return {
      country: 'FR',
      state: state ?? null,
      region: region ?? null,
      type,
      holidayTypes,
      dateStart,
      dateEnd,
      includeEnd,
      count,
      ...(returnDates ? { days } : {}),
      holidaysExcluded: holidaysHit,
    };
  }

  private parseYMD(ymd: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) {
      throw new BadRequestException(`Invalid date "${ymd}". Use YYYY-MM-DD.`);
    }
    return moment(ymd, 'YYYY-MM-DD');
  }

  private yearsRegex(dateStart: string, dateEnd: string) {
    const sY = this.parseYMD(dateStart).year();
    const eY = this.parseYMD(dateEnd).year();
    const years: number[] = [];
    for (let y = sY; y <= eY; y++) years.push(y);
    return `^(${years.join('|')}).*`;
  }

  private countWorkingDaysInRange(
    startInclusive: moment.Moment,
    endExclusive: moment.Moment,
    workingSet: Set<string>,
  ) {
    let c = 0;
    const d = startInclusive.clone();
    while (d.isBefore(endExclusive, 'day')) {
      if (workingSet.has(d.format('YYYY-MM-DD'))) c++;
      d.add(1, 'day');
    }
    return c;
  }

  // ✅ OPT: .lean() ajouté
  async getFrWorkingDaysWithUserCra(args: {
    dateStart: string;
    dateEnd: string;
    type: 'ouvrable' | 'ouvre';
    userId?: string;
    returnDates?: boolean;
  }) {
    const { dateStart, dateEnd, type, userId, returnDates = false } = args;

    const start = this.parseYMD(dateStart);
    const end = this.parseYMD(dateEnd);

    const work = this.getWorkingDaysFR(dateStart, dateEnd, {
      type,
      includeEnd: true,
      returnDates: true,
    });

    const workingSet = new Set((work.days || []).map(String));
    const rangeStart = start.clone();
    const rangeEndExclusive = end.clone().add(1, 'day');

    if (!userId) {
      const res: any = { ...work, type, userId: null, userWorkingday: 0, userCongeDays: 0 };
      if (!returnDates) delete res.days;
      return res;
    }

    // ✅ .lean() ajouté
    const cras = await this.craModule
      .find({
        userId,
        status: 'validated',
        date: { $regex: this.yearsRegex(dateStart, dateEnd), $options: 'i' },
      })
      .lean();

    let userWorkingday = 0;
    let userCongeDays = 0;

    (cras || []).forEach((cra) => {
      ((cra?.listOfActivity as any[]) || []).forEach((ev) => {
        const cat = ev?.extendedProps?.categorie;
        const activity = _.lowerCase(ev?.extendedProps?.activity || '');
        const isTravail = cat === 'travail' && !activity.includes('astreinte') && !activity.includes('hno');
        const isConge = cat === 'conge';
        if (!isTravail && !isConge) return;

        const nb = Number(ev?.extendedProps?.nb ?? 1) || 0;
        if (nb <= 0) return;

        const evStart = moment(ev.start, 'YYYY-MM-DD');
        const evEnd = moment(ev.end, 'YYYY-MM-DD');
        if (!evStart.isValid() || !evEnd.isValid()) return;

        const oStart = moment.max(evStart, rangeStart);
        const oEnd = moment.min(evEnd, rangeEndExclusive);
        if (!oEnd.isAfter(oStart, 'day') && !oEnd.isAfter(oStart)) return;

        const daysInWorking = this.countWorkingDaysInRange(oStart, oEnd, workingSet);
        if (daysInWorking <= 0) return;

        const value = daysInWorking * nb;
        if (isTravail) userWorkingday += value;
        if (isConge) userCongeDays += value;
      });
    });

    const res: any = { ...work, type, userId, userWorkingday, userCongeDays };
    if (!returnDates) delete res.days;
    return res;
  }

  private countOnly(
    start: Date,
    stop: Date,
    hd: Holidays,
    type: WorkdayType,
    holidayTypes: string[],
  ) {
    let count = 0;
    let cur = start;
    while (cur.getTime() <= stop.getTime()) {
      const day = cur.getUTCDay();
      const isWeekendBlocked = type === 'ouvre' ? day === 0 || day === 6 : day === 0;
      if (!isWeekendBlocked) {
        const h = hd.isHoliday(cur);
        const hList = Array.isArray(h) ? h : h ? [h] : [];
        if (!hList.find((x: any) => holidayTypes.includes(x?.type))) count++;
      }
      cur = addDays(cur, 1);
    }
    return count;
  }
}
