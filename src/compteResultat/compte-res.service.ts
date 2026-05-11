/* eslint-disable @typescript-eslint/no-unused-vars */
import { Injectable, forwardRef, Inject, Logger } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as moment from 'moment';
import { isEmpty, isNaN, isNil } from 'lodash';
import * as _ from 'lodash';
import { CompteResDTO, CoutDTO } from './dtos/compte-res-dto';
import { CompteRes, CompteResDocument } from './compte-res.schema';
import { NotificationService } from '../notification/notification.service';
import { notif } from 'src/notification/dtos/notificationDTO';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { CRAService } from 'src/CRA/cra.service';
import { VariableDePaieService } from 'src/variableDePaie/variableDePaie.service';
import { variableDePaieConfigService } from 'src/variableDePaieConfig/variableDePaieConfig.service';
import { UserService } from 'src/user/user.service';
import { NoteFraisService } from 'src/NoteFrais/NoteFrais.service';
import { InvoiceService } from './../invoice/Invoice.service';
import { BCService } from 'src/configuration/BC/BC.service';
import { DashService } from './../Dash/Dash.service';
import { DashCompResService } from './../DashCompRes/DashCompRes.service';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import {
  shouldRunChangeStreamWatchers,
  shouldRunCronJobs,
} from '../common/runtime/run-modes';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CompteResService {
  constructor(
    @InjectModel('CompteRes')
    private readonly CompteResModel: Model<CompteResDocument>,
    private readonly notificationService: NotificationService,
    private readonly SocketGateway: SocketGateway,
    private readonly CRAService: CRAService,
    private readonly variableDePaieService: VariableDePaieService,
    private readonly BCService: BCService,
    private readonly variableDePaieConfigService: variableDePaieConfigService,
    private readonly userService: UserService,
    private readonly noteFraisService: NoteFraisService,
    private readonly dashService: DashService,
    private readonly dashCompResService: DashCompResService,
    @Inject(forwardRef(() => InvoiceService))
    private readonly invoiceService: InvoiceService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.CompteResModel.watch<CompteResDocument>([], {
      fullDocument: 'updateLookup', // get full document after action
    }).on('change', (e: any) => {
      if (['insert', 'update'].includes(e.operationType)) {
        this.SocketGateway.sendFromServerToClient('compteResultat', 'refetech');
      }
    });
  }

  async findCompteResUserLastTwoMonth(
    mat: string,
    month: string,
  ): Promise<any | undefined> {
    let CompteResOld = await this.CompteResModel.find({
      matricule: mat,
    });

    CompteResOld = CompteResOld.filter((o: any) =>
      moment(o?.month, 'YYYY-MM').isBefore(moment(month, 'YYYY-MM')),
    );

    CompteResOld = _.sortBy(CompteResOld, function (o: any) {
      return moment(o.month, 'YYYY-MM');
    });

    return {
      lastMonth: CompteResOld && CompteResOld[CompteResOld?.length - 1],
      BeforlastMonth: CompteResOld && CompteResOld[CompteResOld?.length - 2],
    };
  }
  async findCompteResUserLatestFromCurrentMonth(
    mat: string,
    month: string,
  ): Promise<any | undefined> {
    let CompteResOld = await this.CompteResModel.find({
      matricule: mat,
    });
    CompteResOld = CompteResOld.filter((o: any) =>
      moment(o?.month, 'YYYY-MM').isSameOrBefore(moment(month, 'YYYY-MM')),
    );

    CompteResOld = _.sortBy(CompteResOld, function (o: any) {
      return moment(o?.month, 'YYYY-MM');
    });

    return {
      lastMonth: CompteResOld && CompteResOld[CompteResOld?.length - 1],
    };
  }

  async addCompteRes(CoutDTO: CoutDTO): Promise<any> {
    try {
      const CompteRes = await this.CompteResModel.findOne({
        matricule: CoutDTO.matricule,
        month: CoutDTO.month,
      });

      if (!CompteRes) {
        const oldCompteReSLast = await this.findCompteResUserLastTwoMonth(
          CoutDTO.matricule,
          CoutDTO.month,
        );

        const oldCompteRes = oldCompteReSLast && oldCompteReSLast?.lastMonth;

        const reservesup = isNaN(Number(CoutDTO.reservesup))
          ? 0
          : CoutDTO.reservesup;
        const provisionEpargn = isNaN(Number(CoutDTO.provisionreservepargne))
          ? 0
          : CoutDTO.provisionreservepargne;
        const cost = {
          matricule: CoutDTO.matricule,
          tjmFactLabel: CoutDTO.tjmFactLabel,
          ticketscadeaux: CoutDTO.ticketscadeaux,
          username: CoutDTO.username,
          month: CoutDTO.month,

          brut: CoutDTO.brut,
          chargesalariale: CoutDTO.chargesalariale,
          chargepatronale: CoutDTO.chargepatronale,
          coutglobal: CoutDTO.coutglobal,
          pas: CoutDTO.pas,
          netpayer: CoutDTO.netpayer,
          nbjourtravailler: CoutDTO.nbjourtravailler,
          tjm: CoutDTO.tjm,
          fraispro: CoutDTO.fraispro,
          fraisgestion: CoutDTO.fraisgestion,
          provisionreservutilise: CoutDTO.provisionreservutilise,
          provisionreservepargne: Number(provisionEpargn) + Number(reservesup),
          chargessup: CoutDTO.chargessup,
          chargessuplabel: CoutDTO.chargessuplabel,
          HNO: isNaN(Number(CoutDTO.HNO)) ? 0 : CoutDTO.HNO,
          Astreinte: isNaN(Number(CoutDTO.Astreinte)) ? 0 : CoutDTO.Astreinte,
          reservesup: reservesup,
          reservesuplabel: CoutDTO.reservesuplabel,
        };
        const totalFact =
          Number(cost.nbjourtravailler) * Number(cost.tjm) +
          Number(cost.HNO) +
          Number(cost.Astreinte);
        const fraisProRembourse = Number(cost.fraispro);

        const fraiPro = !isNaN(Number(cost?.chargessup))
          ? Number(cost.fraispro) +
            Number(cost?.chargessup) +
            Number(CoutDTO.ticketscadeaux ?? '0')
          : Number(cost.fraispro) + Number(CoutDTO.ticketscadeaux ?? '0');

        const fraisGestion = (Number(cost.fraisgestion) / 100) * totalFact;
        const enveloppeSalariale =
          totalFact -
          (fraiPro +
            fraisGestion +
            Number(cost?.provisionreservepargne ?? 0) -
            Number(cost?.provisionreservutilise ?? 0));
        const pas =
          cost?.pas !== '' && !isNil(cost?.pas) ? Number(cost?.pas) : 0;
        const DESoldeCA =
          enveloppeSalariale +
          fraiPro -
          Number(cost.coutglobal) +
          Number(!isNil(oldCompteRes) ? oldCompteRes.DESoldeCA : 0) +
          Number(provisionEpargn ?? 0) -
          Number(cost?.provisionreservutilise ?? 0) -
          Number(CoutDTO.ticketscadeaux ?? '0');

        const DEIDFC =
          (0 - Number(cost.brut) / 12 / 3) * 1.2 +
          Number(!isNil(oldCompteRes) ? oldCompteRes.DEIDFC : 0);

        const SoldeCA = Number(
          enveloppeSalariale -
            Number(cost.coutglobal) +
            (fraiPro ?? 0) -
            Number(CoutDTO.ticketscadeaux ?? '0'),
        );

        const res = {
          matricule: cost.matricule,
          tjmFactLabel: cost.tjmFactLabel,
          username: cost.username,
          month: CoutDTO.month,
          cout: cost,
          nbjFact: cost.nbjourtravailler,
          tjmFact: cost.tjm,
          totalFact: totalFact,
          provisionUtil: cost?.provisionreservutilise ?? 0,
          provisionEpargn: cost?.provisionreservepargne ?? 0,
          fraisGestion: fraisGestion,
          fraispro: fraiPro,
          ticketscadeaux: cost.ticketscadeaux,
          enveloppeSalariale: enveloppeSalariale,
          salaireBrut: cost.brut,
          provisionReserveFinBrut:
            enveloppeSalariale -
            Number(cost.coutglobal) +
            fraiPro -
            Number(CoutDTO.ticketscadeaux ?? '0'),
          chargeSocialFiscIndirectes:
            Number(cost.chargesalariale) + Number(cost.chargepatronale),
          salaireNet: Number(cost.netpayer) + pas - fraisProRembourse,
          fraisProRembourse: fraisProRembourse,
          totalVerseAvantImpot: Number(cost.netpayer) + pas,
          tauxImpotSurRevenue: pas,
          totalVerseNetImpot: Number(cost.netpayer),
          DECumulChiffreAffaire:
            totalFact +
            Number(
              !isNil(oldCompteRes) ? oldCompteRes.DECumulChiffreAffaire : 0,
            ),
          DECumulRemunerationBrut:
            Number(cost.brut) +
            Number(
              !isNil(oldCompteRes) ? oldCompteRes.DECumulRemunerationBrut : 0,
            ),
          DECumulRenumerationNetImpot:
            Number(cost.netpayer) +
            Number(
              !isNil(oldCompteRes)
                ? oldCompteRes.DECumulRenumerationNetImpot
                : 0,
            ),
          DESoldeCA: DESoldeCA,
          DEIDFC: DEIDFC,
          DESoldeDispUtil: DESoldeCA + DEIDFC,
          DESoldeCAOld: Number(
            !isNil(oldCompteRes) ? oldCompteRes.DESoldeCA : 0,
          ),
          SoldeCA,

          soldeDispoUtil: (
            Number(enveloppeSalariale - Number(cost.coutglobal) + fraiPro) +
            Number(provisionEpargn) -
            Number(cost?.provisionreservutilise) +
            Number((0 - Number(cost.brut) / 12 / 3) * 1.2)
          ).toFixed(2),

          IDFC: Number((0 - Number(cost.brut) / 12 / 3) * 1.2),

          soldeDispoUtilJR: (
            (Number(enveloppeSalariale - Number(cost.coutglobal) + fraiPro) +
              Number(provisionEpargn) -
              Number(cost?.provisionreservutilise) +
              Number((0 - Number(cost.brut) / 12 / 3) * 1.2)) /
            Number(cost.tjm)
          ).toFixed(2),

          DESoldeDispUtilTJM: Number(
            Number(DESoldeCA + DEIDFC) / Number(cost.tjm),
          ).toFixed(2),
        };

        const newUser = await this.CompteResModel.create({
          matricule: res.matricule,
          username: res.username,
          month: res.month,
          cout: res.cout,
          nbjFact: res.nbjFact,
          tjmFact: res.tjmFact,
          tjmFactLabel: res.tjmFactLabel,
          totalFact: res.totalFact,
          provisionUtil: res.provisionUtil,
          provisionEpargn: res.provisionEpargn,
          fraisGestion: res.fraisGestion,
          fraispro: res.fraispro,
          ticketscadeaux: res.ticketscadeaux,
          enveloppeSalariale: res.enveloppeSalariale,
          salaireBrut: res.salaireBrut,
          provisionReserveFinBrut: res.provisionReserveFinBrut,
          chargeSocialFiscIndirectes: res.chargeSocialFiscIndirectes,
          salaireNet: res.salaireNet,
          fraisProRembourse: res.fraisProRembourse,
          totalVerseAvantImpot: res.totalVerseAvantImpot,
          tauxImpotSurRevenue: res.tauxImpotSurRevenue,
          totalVerseNetImpot: res.totalVerseNetImpot,
          DECumulChiffreAffaire: res.DECumulChiffreAffaire,
          DECumulRemunerationBrut: res.DECumulRemunerationBrut,
          DECumulRenumerationNetImpot: res.DECumulRenumerationNetImpot,
          DESoldeCA: res.DESoldeCA,
          DEIDFC: res.DEIDFC,
          DESoldeDispUtil: res.DESoldeDispUtil,
          chargessup: CoutDTO.chargessup,
          chargessuplabel: CoutDTO.chargessuplabel,
          HNO: CoutDTO.HNO,
          Astreinte: CoutDTO.Astreinte,
          reservesup: CoutDTO.reservesup,
          reservesuplabel: CoutDTO.reservesuplabel,
          DESoldeCAOld: res.DESoldeCAOld,
          SoldeCA: res.SoldeCA,

          soldeDispoUtil: res.soldeDispoUtil,
          DESoldeDispUtilTJM: res.DESoldeDispUtilTJM,
          soldeDispoUtilJR: res.soldeDispoUtilJR,
          IDFC: res.IDFC,
        });

        newUser.save();
        this.eventEmitter.emit('dashboard.refresh', { month: CoutDTO.month });
        const notif = {
          avatarIcon: 'Briefcase',
          color: 'light-info',
          avatarContent: '',
          img: '',
          type: 'CompteRes',
          title: 'New CompteRes',
          link: `/pages/Mycomptres/${res.matricule}/${res.matricule}`,
          subtitle: 'New CompteRes For month ' + CoutDTO.month,
        };
        this.notificationService.addNotif(res.matricule, notif);
        return newUser;
      } else {
        throw new HttpException(
          'CompteRes already exist',
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  extractMonthAndYear = (str) => {
    const regex = /([A-Za-z]+)\s(\d{4})/; // matches a month name followed by a 4-digit year
    const match = str.match(regex);
    if (match) {
      const month = match[1];
      const year = match[2];
      return { month, year };
    } else {
      return null; // no match found
    }
  };
  async addListeCompteRes(data: any): Promise<any> {
    // check if data is valid => no missing fields
    const sentenceOfMonth = _.deburr(data[0][Object.keys(data[0])[0]]);
    const extractedDate = this.extractMonthAndYear(sentenceOfMonth);
    const monthNumber = {
      janvier: '01',
      fevrier: '02',
      mars: '03',
      avril: '04',
      mai: '05',
      juin: '06',
      juillet: '07',
      aout: '08',
      septembre: '09',
      octobre: '10',
      novembre: '11',
      decembre: '12',
    };

    const date = `${extractedDate.year}-${
      monthNumber[_.lowerCase(extractedDate.month)]
    }`;

    const listOfUserCost = data.slice(
      data.findIndex((obj) => mongoose.isValidObjectId(obj.matricule.trim())),
      data.length,
    );

    const errorList = [];
    listOfUserCost.forEach((element) => {
      const missingFields = _.difference(
        [
          'matricule',
          'username',
          'brut',
          'chargesalariale',
          'chargepatronale',
          'coutglobal',
          'pas',
          'netpayer',
          // 'nbjourtravailler',
          // 'tjm',
          // 'fraispro',
          // 'fraisgestion',
        ],
        Object.keys(element),
      );
      if (missingFields.length > 0) {
        errorList.push({
          userName: element.username,
          missingFields: missingFields,
        });
      }
    });

    if (errorList.length > 0) {
      throw new HttpException(errorList, HttpStatus.BAD_REQUEST);
    } else {
      // check if there's existing CompteRes for the date => deleting existing users
      // start
      const arrayOfPromiseToCheckUser = [];
      let listOfExistingUser = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseToCheckUser.push(
          this.CompteResModel.findOne({
            matricule: element.matricule.trim(),
            month: date,
          }),
        );
      }
      await Promise.all(arrayOfPromiseToCheckUser).then((res) => {
        listOfExistingUser = _.compact(res);
      });

      const arrayOfPromiseToDeleteExistingUser = [];
      listOfExistingUser.forEach((el) => {
        arrayOfPromiseToDeleteExistingUser.push(
          this.CompteResModel.findByIdAndDelete(new Types.ObjectId(el?._id)),
        );
      });
      await Promise.all(arrayOfPromiseToDeleteExistingUser);

      // end
      // get old data of user for previous month
      // start

      const arrayOfPromiseOldUser = [];
      let listOfUserOldMonth = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseOldUser.push(
          this.findCompteResUserLastTwoMonth(element.matricule.trim(), date),
        );
      }

      await Promise.all(arrayOfPromiseOldUser).then((res: any) => {
        listOfUserOldMonth = _.compact(res?.map((el) => el?.lastMonth));
      });
      // end

      //getCraInfo
      let listOfUserCraInfo = [];
      const arrayOfPromiseCraInfo = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseCraInfo.push(
          this.CRAService.getCurrentMonthNBDaysWorkedStatusByMonth(
            element.matricule.trim(),
            date,
          ),
        );
      }

      try {
        await Promise.all(arrayOfPromiseCraInfo).then((res) => {
          listOfUserCraInfo = _.compact(res);
        });
      } catch (error) {}

      //************************************************************* */

      let listOfUserVpUser = [];
      const arrayOfPromiseVpUser = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseVpUser.push(
          this.variableDePaieService.findVariableDePaieByUserIdAndMonth(
            element.matricule.trim(),
            date,
          ),
        );
      }
      try {
        await Promise.all(arrayOfPromiseVpUser).then((res) => {
          listOfUserVpUser = _.compact(res);
        });
      } catch (error) {}

      //************************************************************* */

      let listOfUserVpUserConfig = [];
      const arrayOfPromiseVpUserConfig = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseVpUserConfig.push(
          this.variableDePaieConfigService.findvariableDePaieConfigByUserId(
            element.matricule.trim(),
          ),
        );
      }

      try {
        await Promise.all(arrayOfPromiseVpUserConfig).then((res) => {
          listOfUserVpUserConfig = _.compact(res);
        });
      } catch (error) {}

      //************************************************************* */
      let listOfUserTJM = [];
      const arrayOfPromiseTJM = [];
      for (const element of listOfUserCost ?? []) {
        arrayOfPromiseTJM.push(
          this.userService.findUserById(element.matricule.trim()),
        );
      }

      try {
        await Promise.all(arrayOfPromiseTJM).then((res) => {
          listOfUserTJM = _.compact(res);
        });
      } catch (error) {}

      // calculate amounts
      //start
      const FinalRes = [];
      const FinalResData = [];
      await listOfUserCost.forEach((element) => {
        const oldElement = listOfUserOldMonth.find(
          (el) => el.matricule === element.matricule.trim(),
        );

        //************************************************************* */
        const CRA = listOfUserCraInfo.find((el) =>
          new Types.ObjectId(element.matricule.trim()).equals(el.userId),
        );

        const VP = listOfUserVpUser.find((el) =>
          new Types.ObjectId(element.matricule.trim()).equals(el?.user._id),
        );

        const VPCONFIG = listOfUserVpUserConfig.find((el) =>
          new Types.ObjectId(element.matricule.trim()).equals(el?.user?._id),
        );

        const USER = listOfUserTJM.find((el) =>
          new Types.ObjectId(element.matricule.trim()).equals(el?.user._id),
        );

        const DATAConfig = {
          CRA,
          VP,
          VPCONFIG,
          USER,
        };
        FinalResData.push(DATAConfig);

        //************************************************************* */

        const provisionUtil = isNaN(Number(VP?.utilRes?.value))
          ? 0
          : Number(VP?.utilRes?.value);
        // isNaN(Number(CRA?.CRAinfo?.usedamount))
        // ? 0
        // : Number(CRA?.CRAinfo?.usedamount);

        const provisionEpargn = isNaN(
          Number(VP?.Reservesuplementaire?.value ?? '0'),
        )
          ? 0
          : VP?.Reservesuplementaire?.value ?? 0;

        const HNO = isNaN(Number(VP?.HNO?.value)) ? 0 : VP?.HNO?.value;

        const cooptation = isNaN(Number(VP?.cooptation?.value))
          ? 0
          : Number(VP?.cooptation?.value);

        const Astreinte = isNaN(Number(element?.Astreinte))
          ? 0
          : element?.Astreinte;

        const totalFact =
          Number(
            USER?.user?.jobType === 'fortait' ? '18' : VP?.NBFact?.value ?? '0',
          ) *
            Number(
              CRA?.userInfo?.profileData?.TJM ?? USER.user.profileData?.TJM,
            ) +
          Number(HNO) +
          Number(cooptation) +
          Number(Astreinte);
        const fraisProRembourse = Number(VP?.totaldesFrais?.value ?? '0');

        let fraiPro = !isNaN(Number(provisionUtil))
          ? Number(VP?.totaldesFrais?.value ?? '0') //+ Number(provisionUtil)
          : Number(VP?.totaldesFrais?.value ?? '0');

        fraiPro = fraiPro + Number(VP?.ticketscadeaux?.value ?? '0');

        const fraisGestion =
          (Number(VPCONFIG?.fraisGestion?.value ?? '0') / 100) * totalFact;

        const enveloppeSalariale =
          totalFact -
          (fraiPro +
            fraisGestion +
            Number(provisionEpargn ?? 0) -
            Number(provisionUtil ?? 0));
        const pas =
          element?.pas !== '' && !isNil(element?.pas)
            ? Number(element?.pas)
            : 0;

        const DESoldeCA =
          enveloppeSalariale +
          fraiPro -
          Number(element.coutglobal) +
          Number(!isNil(oldElement) ? oldElement.DESoldeCA : 0) +
          Number(provisionEpargn ?? 0) -
          Number(provisionUtil ?? 0) -
          Number(VP?.ticketscadeaux?.value ?? '0'); //Number(element?.provisionreservutilise ?? 0);
        const DEIDFC =
          (0 - Number(element.brut) / 12 / 3) * 1.2 +
          Number(!isNil(oldElement) ? oldElement.DEIDFC : 0);

        const SoldeCA = Number(
          enveloppeSalariale -
            Number(element.coutglobal) +
            (fraiPro ?? 0) -
            Number(VP?.ticketscadeaux?.value ?? '0'),
        );

        const cout = {
          ...element,
          HNO: HNO,
          nbjourtravailler:
            USER?.user?.jobType === 'fortait' ? 18 : VP?.NBFact?.value ?? 0,
          tjm: CRA?.userInfo?.profileData?.TJM ?? USER.user.profileData?.TJM,
          fraispro: Number(fraiPro) ?? 0,
          fraisgestion: Number(VPCONFIG?.fraisGestion?.value ?? '0'),
          ticketscadeaux: Number(VP?.ticketscadeaux?.value ?? '0'),
        };

        const obj = {
          matricule: element.matricule.trim(),
          username: element.username,
          month: date,
          cout: cout,
          nbjFact:
            USER?.user?.jobType === 'fortait' ? 18 : VP?.NBFact?.value ?? 0,
          tjmFact:
            CRA?.userInfo?.profileData?.TJM ?? USER.user.profileData?.TJM,
          totalFact: totalFact ?? 0,
          provisionUtil: provisionUtil ?? 0,
          provisionEpargn: provisionEpargn ?? 0,
          fraisGestion: fraisGestion ?? 0,
          fraispro: fraiPro ?? 0,
          enveloppeSalariale: enveloppeSalariale,
          salaireBrut: element.brut,
          provisionReserveFinBrut:
            enveloppeSalariale -
            Number(element.coutglobal) +
            fraiPro -
            Number(VP?.ticketscadeaux?.value ?? '0'),
          chargeSocialFiscIndirectes:
            Number(element.chargesalariale) + Number(element.chargepatronale),
          salaireNet: Number(element.netpayer) + pas - fraisProRembourse,
          fraisProRembourse: fraisProRembourse,
          totalVerseAvantImpot: Number(element.netpayer) + pas,
          tauxImpotSurRevenue: pas,
          totalVerseNetImpot: Number(element.netpayer),
          DECumulChiffreAffaire:
            totalFact +
            Number(!isNil(oldElement) ? oldElement.DECumulChiffreAffaire : 0),
          DECumulRemunerationBrut:
            Number(element.brut) +
            Number(!isNil(oldElement) ? oldElement.DECumulRemunerationBrut : 0),
          DECumulRenumerationNetImpot:
            Number(element.netpayer) -
            pas +
            Number(
              !isNil(oldElement) ? oldElement.DECumulRenumerationNetImpot : 0,
            ),
          DESoldeCA: DESoldeCA,
          DEIDFC: DEIDFC,
          DESoldeDispUtil: DESoldeCA + DEIDFC,
          chargessup: element?.chargessup,
          chargessuplabel: element?.chargessuplabel,
          HNO: HNO,
          cooptation: element?.cooptation,
          Astreinte: element?.Astreinte,
          reservesup: element?.reservesup,
          reservesuplabel: element?.reservesuplabel,
          DESoldeCAOld: Number(!isNil(oldElement) ? oldElement.DESoldeCA : 0),
          SoldeCA,

          soldeDispoUtil: (
            Number(enveloppeSalariale ?? '0') -
            Number(element.coutglobal ?? '0') +
            Number(fraiPro ?? '0') +
            Number(provisionEpargn ?? '0') -
            Number(element?.provisionreservutilise ?? '0') +
            Number((0 - Number(element.brut ?? '0') / 12 / 3) * 1.2)
          ).toFixed(2),

          IDFC: Number((0 - Number(element.brut) / 12 / 3) * 1.2),

          soldeDispoUtilJR: (
            (Number(enveloppeSalariale ?? '0') -
              Number(element.coutglobal ?? '0') +
              Number(fraiPro ?? '0') +
              Number(provisionEpargn ?? '0') -
              Number(element?.provisionreservutilise ?? '0') +
              Number((0 - Number(element?.brut ?? '0') / 12 / 3) * 1.2)) /
            Number(
              CRA?.userInfo?.profileData?.TJM ?? USER.user.profileData?.TJM,
            )
          ).toFixed(2),
          ticketscadeaux: Number(VP?.ticketscadeaux?.value ?? '0'),
          DESoldeDispUtilTJM: Number(
            Number(DESoldeCA + DEIDFC) /
              Number(
                CRA?.userInfo?.profileData?.TJM ?? USER.user.profileData?.TJM,
              ),
          ).toFixed(2),
        };
        FinalRes.push(obj);
      });
      // end

      // saving data
      // start
      const arrayOfPromiseToCreateUsersRes = [];
      FinalRes.forEach((element) => {
        arrayOfPromiseToCreateUsersRes.push(
          this.CompteResModel.create({
            matricule: element.matricule.trim(),
            username: element.username,
            month: element.month,
            cout: element.cout,
            nbjFact: element.nbjFact,
            tjmFact: element.tjmFact,
            totalFact: element.totalFact,
            provisionUtil: element.provisionUtil,
            provisionEpargn: element.provisionEpargn,
            fraisGestion: element.fraisGestion,
            fraispro: element.fraispro,
            enveloppeSalariale: element.enveloppeSalariale,
            salaireBrut: element.salaireBrut,
            provisionReserveFinBrut: element.provisionReserveFinBrut,
            chargeSocialFiscIndirectes: element.chargeSocialFiscIndirectes,
            salaireNet: element.salaireNet,
            fraisProRembourse: element.fraisProRembourse,
            totalVerseAvantImpot: element.totalVerseAvantImpot,
            tauxImpotSurRevenue: element.tauxImpotSurRevenue,
            totalVerseNetImpot: element.totalVerseNetImpot,
            DECumulChiffreAffaire: element.DECumulChiffreAffaire,
            DECumulRemunerationBrut: element.DECumulRemunerationBrut,
            DECumulRenumerationNetImpot: element.DECumulRenumerationNetImpot,
            DESoldeCA: element.DESoldeCA,
            DEIDFC: element.DEIDFC,
            DESoldeDispUtil: element.DESoldeDispUtil,
            chargessup: element.chargessup,
            chargessuplabel: element.chargessuplabel,
            HNO: element.HNO,
            cooptation: element.cooptation,
            Astreinte: element.Astreinte,
            reservesup: element.reservesup,
            reservesuplabel: element.reservesuplabel,
            DESoldeCAOld: element.DESoldeCAOld,
            SoldeCA: element.SoldeCA,
            soldeDispoUtil: element.soldeDispoUtil,
            DESoldeDispUtilTJM: element.DESoldeDispUtilTJM,
            soldeDispoUtilJR: element.soldeDispoUtilJR,
            ticketscadeaux: element.ticketscadeaux,
            IDFC: element.IDFC,
          }),
        );
      });

      const arrayOfPromiseToNafication = [];
      FinalRes.forEach((element) => {
        arrayOfPromiseToNafication.push(
          this.notificationService.addNotif(element.matricule.trim(), {
            avatarIcon: 'Briefcase',
            color: 'light-info',
            type: 'CompteRes',
            avatarContent: '',
            img: '',
            title: 'New CompteRes',
            link: `/pages/Mycomptres/${element.matricule.trim()}/${
              element.month
            }`,
            subtitle: 'New CompteRes For month ' + element.month,
          }),
        );
      });
      await Promise.all(arrayOfPromiseToCreateUsersRes);
      await Promise.all(arrayOfPromiseToNafication);
      this.eventEmitter.emit('dashboard.refresh', { month: date });
      return FinalRes;
    }
  }

  async updateCoutAndRecalculate(
    matricule: string,
    month: string,
    body: {
      brut: string;
      chargesalariale: string;
      chargepatronale: string;
      coutglobal: string;
      pas: string;
      netpayer: string;

      nbjourtravailler: string;
      tjm: string;
      tjmFactLabel: string;
      fraispro: string;
      fraisgestion: string;
      provisionreservutilise: string;
      provisionreservepargne: string;
      chargessup: string;
      chargessuplabel: string;
      HNO: string;
      cooptation: string;
      Astreinte: string;
      reservesup: string;
      reservesuplabel: string;
      ticketscadeaux: string;
    },
  ): Promise<any> {
    const CompteRes = await this.CompteResModel.findOne({
      matricule: matricule,
      month: month,
    });

    if (CompteRes) {
      const oldCompteReSLast = await this.findCompteResUserLastTwoMonth(
        matricule,
        month,
      );
      const oldCompteRes = oldCompteReSLast && oldCompteReSLast?.lastMonth;

      const reservesup = isNaN(Number(body.reservesup)) ? 0 : body.reservesup;
      const provisionEpargn = isNaN(Number(body.provisionreservepargne))
        ? 0
        : body.provisionreservepargne;
      const cost = {
        matricule: matricule,
        username: CompteRes.cout.username,
        ticketscadeaux: body.ticketscadeaux,
        month: month,

        brut: !isNil(body.brut) ? body.brut : CompteRes.cout.brut,
        chargesalariale: !isNil(body.chargesalariale)
          ? body.chargesalariale
          : CompteRes.cout.chargesalariale,

        chargepatronale: !isNil(body.chargepatronale)
          ? body.chargepatronale
          : CompteRes.cout.chargepatronale,

        coutglobal: !isNil(body.coutglobal)
          ? body.coutglobal
          : CompteRes.cout.coutglobal,

        pas: !isNil(body.pas) ? body.pas : CompteRes.cout.pas,
        netpayer: !isNil(body.netpayer)
          ? body.netpayer
          : CompteRes.cout.netpayer,

        nbjourtravailler: !isNil(body.nbjourtravailler)
          ? body.nbjourtravailler
          : CompteRes.cout.nbjourtravailler,
        tjm: !isNil(body?.tjm) ? body?.tjm : CompteRes.cout.tjm,
        fraispro: !isNil(body?.fraispro)
          ? body?.fraispro
          : CompteRes.cout.fraispro,
        fraisgestion: !isNil(body?.fraisgestion)
          ? body?.fraisgestion
          : CompteRes.cout.fraisgestion,
        provisionreservutilise: !isNil(body?.provisionreservutilise)
          ? body?.provisionreservutilise
          : CompteRes.cout.provisionreservutilise,
        provisionreservepargne: Number(provisionEpargn) + Number(reservesup),
        chargessup: body.chargessup,
        chargessuplabel: body.chargessuplabel,
        HNO: isNaN(Number(body.HNO)) ? 0 : body.HNO,
        cooptation: isNaN(Number(body.cooptation)) ? 0 : body.cooptation,
        Astreinte: isNaN(Number(body.Astreinte)) ? 0 : body.Astreinte,
        reservesup: reservesup,
        reservesuplabel: body.reservesuplabel,
        tjmFactLabel: body.tjmFactLabel,
      };

      const totalFact =
        Number(cost.nbjourtravailler) * Number(cost.tjm) +
        Number(cost.HNO) +
        Number(cost.cooptation) +
        Number(cost.Astreinte);
      const fraisProRembourse = Number(cost.fraispro);

      const fraiPro = !isNaN(Number(cost?.chargessup))
        ? Number(cost.fraispro) +
          Number(cost?.chargessup) +
          Number(body.ticketscadeaux ?? '0')
        : Number(cost.fraispro) + Number(body.ticketscadeaux ?? '0');

      const fraisGestion = !isNil(body?.fraisgestion)
        ? (Number(cost.fraisgestion) / 100) * totalFact
        : cost.fraisgestion;
      const enveloppeSalariale =
        totalFact -
        (fraiPro +
          Number(fraisGestion) +
          Number(cost?.provisionreservepargne ?? 0) -
          Number(cost?.provisionreservutilise ?? 0));
      const pas = cost?.pas !== '' && !isNil(cost?.pas) ? Number(cost?.pas) : 0;

      const DESoldeCA =
        enveloppeSalariale +
        fraiPro -
        Number(cost.coutglobal) +
        Number(!isNil(oldCompteRes) ? oldCompteRes.DESoldeCA : 0) +
        Number(provisionEpargn ?? 0) -
        Number(cost?.provisionreservutilise ?? 0) -
        Number(body.ticketscadeaux ?? '0');

      const DEIDFC =
        (0 - Number(cost.brut) / 12 / 3) * 1.2 +
        Number(!isNil(oldCompteRes) ? oldCompteRes.DEIDFC : 0);

      const SoldeCA =
        Number(enveloppeSalariale - Number(cost.coutglobal) + (fraiPro ?? 0)) -
        Number(body.ticketscadeaux ?? '0');

      const res = {
        matricule: cost.matricule,
        username: cost.username,
        ticketscadeaux: cost.ticketscadeaux,
        month: month,
        cout: cost,
        nbjFact: cost.nbjourtravailler,
        tjmFact: cost.tjm,
        totalFact: totalFact,
        provisionUtil: cost?.provisionreservutilise ?? 0,
        provisionEpargn: cost?.provisionreservepargne ?? 0,
        fraisGestion: fraisGestion,
        fraispro: fraiPro,
        enveloppeSalariale: enveloppeSalariale,
        salaireBrut: cost.brut,
        tjmFactLabel: body.tjmFactLabel,
        provisionReserveFinBrut:
          enveloppeSalariale -
          Number(cost.coutglobal) +
          fraiPro -
          Number(body.ticketscadeaux ?? '0'),
        chargeSocialFiscIndirectes:
          Number(cost.chargesalariale) + Number(cost.chargepatronale),
        salaireNet: Number(cost.netpayer) + pas - fraisProRembourse,
        fraisProRembourse: fraisProRembourse,
        totalVerseAvantImpot: Number(cost.netpayer) + pas,
        tauxImpotSurRevenue: pas,
        totalVerseNetImpot: Number(cost.netpayer),
        DECumulChiffreAffaire:
          totalFact +
          Number(!isNil(oldCompteRes) ? oldCompteRes.DECumulChiffreAffaire : 0),
        DECumulRemunerationBrut:
          Number(cost.brut) +
          Number(
            !isNil(oldCompteRes) ? oldCompteRes.DECumulRemunerationBrut : 0,
          ),
        DECumulRenumerationNetImpot:
          Number(cost.netpayer) -
          pas +
          Number(
            !isNil(oldCompteRes) ? oldCompteRes.DECumulRenumerationNetImpot : 0,
          ),
        DESoldeCA: DESoldeCA,
        DEIDFC: DEIDFC,
        DESoldeDispUtil: DESoldeCA + DEIDFC,
        DESoldeCAOld: Number(!isNil(oldCompteRes) ? oldCompteRes.DESoldeCA : 0),
        SoldeCA,

        soldeDispoUtil: (
          Number(enveloppeSalariale - Number(cost.coutglobal) + fraiPro) +
          Number(provisionEpargn) -
          Number(cost?.provisionreservutilise) +
          Number((0 - Number(cost.brut) / 12 / 3) * 1.2)
        ).toFixed(2),

        IDFC: Number((0 - Number(cost.brut) / 12 / 3) * 1.2),

        soldeDispoUtilJR: (
          (Number(enveloppeSalariale - Number(cost.coutglobal) + fraiPro) +
            Number(provisionEpargn) -
            Number(cost?.provisionreservutilise) +
            Number((0 - Number(cost.brut) / 12 / 3) * 1.2)) /
          Number(cost.tjm)
        ).toFixed(2),

        DESoldeDispUtilTJM: Number(
          Number(DESoldeCA + DEIDFC) / Number(cost.tjm),
        ).toFixed(2),
      };
      const updatedCompteRes = await this.CompteResModel.findByIdAndUpdate(
        CompteRes._id,
        {
          cout: res.cout,
          nbjFact: res.nbjFact,
          tjmFact: res.tjmFact,
          totalFact: res.totalFact,
          provisionUtil: res.provisionUtil,
          provisionEpargn: res.provisionEpargn,
          fraisGestion: res.fraisGestion,
          fraispro: res.fraispro,
          ticketscadeaux: res.ticketscadeaux,
          enveloppeSalariale: res.enveloppeSalariale,
          salaireBrut: res.salaireBrut,
          provisionReserveFinBrut: res.provisionReserveFinBrut,
          chargeSocialFiscIndirectes: res.chargeSocialFiscIndirectes,
          salaireNet: res.salaireNet,
          fraisProRembourse: res.fraisProRembourse,
          totalVerseAvantImpot: res.totalVerseAvantImpot,
          tauxImpotSurRevenue: res.tauxImpotSurRevenue,
          totalVerseNetImpot: res.totalVerseNetImpot,
          DECumulChiffreAffaire: res.DECumulChiffreAffaire,
          DECumulRemunerationBrut: res.DECumulRemunerationBrut,
          DECumulRenumerationNetImpot: res.DECumulRenumerationNetImpot,
          DESoldeCA: res.DESoldeCA,
          DEIDFC: res.DEIDFC,
          DESoldeDispUtil: res.DESoldeDispUtil,
          chargessup: body.chargessup,
          chargessuplabel: body.chargessuplabel,
          HNO: body.HNO,
          cooptation: body.cooptation,
          Astreinte: body.Astreinte,
          reservesup: body.reservesup,
          reservesuplabel: body.reservesuplabel,
          DESoldeCAOld: res.DESoldeCAOld,
          SoldeCA: res.SoldeCA,
          tjmFactLabel: res.tjmFactLabel,
          soldeDispoUtil: res.soldeDispoUtil,
          DESoldeDispUtilTJM: res.DESoldeDispUtilTJM,
          soldeDispoUtilJR: res.soldeDispoUtilJR,
          IDFC: res.IDFC,
        },
      );

      this.eventEmitter.emit('dashboard.refresh', { month });
      // Cascade non-bloquante : retourne immédiatement, recalcul en arrière-plan
      this.recalculateCascadeFromMonth(matricule, month).catch((err) =>
        this.logger.error(`Cascade recalcul échoué (${matricule}/${month}): ${err.message}`),
      );
      return updatedCompteRes;
    } else {
      throw new HttpException('CompteRes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  /**
   * Recalcule en cascade tous les mois suivants pour un consultant.
   * Seuls les champs cumulatifs DE sont mis à jour (DESoldeCA, DEIDFC,
   * DECumulChiffreAffaire, DECumulRemunerationBrut, DECumulRenumerationNetImpot,
   * DESoldeDispUtil, DESoldeDispUtilTJM, DESoldeCAOld).
   * Les champs mensuels (totalFact, enveloppeSalariale, SoldeCA…) ne changent pas.
   *
   * Optimisations :
   * - 1 seul find() en base pour charger tous les mois du consultant
   * - Valeurs cumulatives propagées en mémoire (pas de findOne par itération)
   * - bulkWrite() pour envoyer toutes les mises à jour en 1 seule requête
   * - dashboard.refresh émis une seule fois par année impactée (pas par mois)
   */
  private async recalculateCascadeFromMonth(
    matricule: string,
    fromMonth: string,
  ): Promise<void> {
    // 1 seul appel DB : tous les CompteRes du consultant triés chronologiquement
    const all = _.sortBy(
      await this.CompteResModel.find({ matricule }).lean(),
      (o: any) => moment(o.month, 'YYYY-MM').valueOf(),
    );

    // Mois modifié (point de départ) — on en a besoin pour initialiser les cumuls
    const startRecord = all.find((o: any) => o.month === fromMonth);
    if (!startRecord) return;

    // Mois strictement postérieurs au mois modifié
    const subsequent = all.filter((o: any) =>
      moment(o.month, 'YYYY-MM').isAfter(moment(fromMonth, 'YYYY-MM')),
    );
    if (subsequent.length === 0) return;

    // Curseur en mémoire : commence avec les valeurs du mois modifié (déjà sauvegardé)
    let prevDESoldeCA = Number(startRecord.DESoldeCA ?? 0);
    let prevDEIDFC = Number(startRecord.DEIDFC ?? 0);
    let prevDECumulCA = Number(startRecord.DECumulChiffreAffaire ?? 0);
    let prevDECumulBrut = Number(startRecord.DECumulRemunerationBrut ?? 0);
    let prevDECumulNet = Number(startRecord.DECumulRenumerationNetImpot ?? 0);

    const bulkOps: any[] = [];
    const affectedYears = new Set<string>();

    for (const cr of subsequent) {
      const enveloppeSalariale = Number(cr.enveloppeSalariale ?? 0);
      const fraiPro = Number(cr.fraispro ?? 0);
      const coutglobal = Number(cr.cout?.coutglobal ?? 0);
      const provisionEpargn = Number(cr.cout?.provisionreservepargne ?? 0);
      const provisionUtil = Number(cr.cout?.provisionreservutilise ?? 0);
      const ticketscadeaux = Number(cr.ticketscadeaux ?? 0);
      const brut = Number(cr.cout?.brut ?? 0);
      const netpayer = Number(cr.cout?.netpayer ?? 0);
      const pas = Number(cr.cout?.pas ?? 0);
      const tjm = Number(cr.cout?.tjm ?? cr.tjmFact ?? 1);
      const IDFC = Number(cr.IDFC ?? (0 - brut / 12 / 3) * 1.2);
      const totalFact = Number(cr.totalFact ?? 0);

      const newDESoldeCA =
        enveloppeSalariale +
        fraiPro -
        coutglobal +
        prevDESoldeCA +
        provisionEpargn -
        provisionUtil -
        ticketscadeaux;

      const newDEIDFC = IDFC + prevDEIDFC;
      const newDECumulCA = totalFact + prevDECumulCA;
      const newDECumulBrut = brut + prevDECumulBrut;
      const newDECumulNet = netpayer - pas + prevDECumulNet;
      const newDESoldeDispUtil = newDESoldeCA + newDEIDFC;
      const newDESoldeDispUtilTJM =
        tjm > 0 ? (newDESoldeDispUtil / tjm).toFixed(2) : '0';

      bulkOps.push({
        updateOne: {
          filter: { _id: cr._id },
          update: {
            $set: {
              DESoldeCA: newDESoldeCA,
              DEIDFC: newDEIDFC,
              DECumulChiffreAffaire: newDECumulCA,
              DECumulRemunerationBrut: newDECumulBrut,
              DECumulRenumerationNetImpot: newDECumulNet,
              DESoldeDispUtil: newDESoldeDispUtil,
              DESoldeDispUtilTJM: newDESoldeDispUtilTJM,
              DESoldeCAOld: prevDESoldeCA,
            },
          },
        },
      });

      affectedYears.add(cr.month.substring(0, 4));

      // Propage les nouvelles valeurs pour le mois suivant
      prevDESoldeCA = newDESoldeCA;
      prevDEIDFC = newDEIDFC;
      prevDECumulCA = newDECumulCA;
      prevDECumulBrut = newDECumulBrut;
      prevDECumulNet = newDECumulNet;
    }

    // 1 seule requête DB pour toutes les mises à jour
    if (bulkOps.length > 0) {
      await this.CompteResModel.bulkWrite(bulkOps);
    }

    // 1 événement par année affectée (le listener recalcule DashCompRes par mois)
    for (const year of affectedYears) {
      this.eventEmitter.emit('dashboard.refresh', {
        month: `${year}-${fromMonth.substring(5)}`,
      });
    }
  }

  async UpdateCompteResFields(
    matricule: string,
    month: string,
    body: {
      DESoldeCA: string;
      DEIDFC: string;
      SoldeCA: string;
      SoldeCALabel: string;
      tjmFactLabel: string;
      provisionUtil: string;
      provisionEpargn: string;
      IDFC: string;
      soldeDispoUtil: string;
      soldeDispoUtilJR: string;
      DECumulChiffreAffaire: string;
      DECumulRemunerationBrut: string;
      DECumulRenumerationNetImpot: string;
      DESoldeDispUtil: string;
      DESoldeDispUtilTJM: string;
    },
  ): Promise<any> {
    const CompteRes = await this.CompteResModel.findOne({
      matricule: matricule,
      month: month,
    });

    if (CompteRes) {
      const updatedCompteRes = await this.CompteResModel.findByIdAndUpdate(
        CompteRes._id,
        {
          cout: CompteRes.cout,
          nbjFact: CompteRes.nbjFact,
          tjmFactLabel: body.tjmFactLabel,
          tjmFact: CompteRes.tjmFact,
          totalFact: CompteRes.totalFact,
          fraisGestion: CompteRes.fraisGestion,
          fraispro: CompteRes.fraispro,
          enveloppeSalariale: CompteRes.enveloppeSalariale,
          salaireBrut: CompteRes.salaireBrut,
          provisionReserveFinBrut: CompteRes.provisionReserveFinBrut,
          chargeSocialFiscIndirectes: CompteRes.chargeSocialFiscIndirectes,
          salaireNet: CompteRes.salaireNet,
          fraisProRembourse: CompteRes.fraisProRembourse,
          totalVerseAvantImpot: CompteRes.totalVerseAvantImpot,
          tauxImpotSurRevenue: CompteRes.tauxImpotSurRevenue,
          totalVerseNetImpot: CompteRes.totalVerseNetImpot,
          DESoldeCA: !isNil(body?.DESoldeCA)
            ? Number(body?.DESoldeCA)
            : CompteRes.DESoldeCA,

          SoldeCA: isNil(body?.SoldeCA)
            ? CompteRes.SoldeCA
            : Number(body?.SoldeCA),

          SoldeCALabel: isNil(body?.SoldeCA)
            ? CompteRes.SoldeCALabel
            : body?.SoldeCALabel,
          DEIDFC: !isNil(body?.DEIDFC)
            ? Number(body?.DEIDFC)
            : CompteRes.DEIDFC,
          chargessup: CompteRes.chargessup,
          chargessuplabel: CompteRes.chargessuplabel,
          HNO: CompteRes.HNO,
          cooptation: CompteRes.cooptation,
          Astreinte: CompteRes.Astreinte,
          reservesup: CompteRes.reservesup,
          reservesuplabel: CompteRes.reservesuplabel,
          DESoldeCAOld: CompteRes.DESoldeCAOld,
          provisionUtil: isNil(body?.provisionUtil)
            ? CompteRes.provisionUtil
            : Number(body?.provisionUtil),
          provisionEpargn: isNil(body?.provisionEpargn)
            ? CompteRes.provisionEpargn
            : Number(body?.provisionEpargn),
          IDFC: isNil(body?.IDFC) ? CompteRes.IDFC : Number(body?.IDFC),
          soldeDispoUtil: isNil(body?.soldeDispoUtil)
            ? CompteRes.soldeDispoUtil
            : Number(body?.soldeDispoUtil),
          soldeDispoUtilJR: isNil(body?.soldeDispoUtilJR)
            ? CompteRes.soldeDispoUtilJR
            : Number(body?.soldeDispoUtilJR),
          DECumulChiffreAffaire: isNil(body?.DECumulChiffreAffaire)
            ? CompteRes.DECumulChiffreAffaire
            : Number(body?.DECumulChiffreAffaire),
          DECumulRemunerationBrut: isNil(body?.DECumulRemunerationBrut)
            ? CompteRes.DECumulRemunerationBrut
            : Number(body?.DECumulRemunerationBrut),
          DECumulRenumerationNetImpot: isNil(body?.DECumulRenumerationNetImpot)
            ? CompteRes.DECumulRenumerationNetImpot
            : Number(body?.DECumulRenumerationNetImpot),
          DESoldeDispUtil: isNil(body?.DESoldeDispUtil)
            ? CompteRes.DESoldeDispUtil
            : Number(body?.DESoldeDispUtil),
          DESoldeDispUtilTJM: isNil(body?.DESoldeDispUtilTJM)
            ? CompteRes.DESoldeDispUtilTJM
            : Number(body?.DESoldeDispUtilTJM),
        },
      );

      this.eventEmitter.emit('dashboard.refresh', { month });
      return updatedCompteRes;
    } else {
      throw new HttpException('CompteRes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async deleteCompteRes(id: string): Promise<CompteRes | undefined> {
    const CompteRes = await this.CompteResModel.findOneAndDelete({ _id: id });
    if (!CompteRes) {
      throw new HttpException('CompteRes Not Found ', HttpStatus.NOT_FOUND);
    } else {
      this.eventEmitter.emit('dashboard.refresh', { month: CompteRes.month });
      return CompteRes;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.CompteResModel.deleteMany();
    const parList = await this.CompteResModel.insertMany(JSON.parse(data));
    const months = [...new Set((parList as any[]).map((el) => el.month).filter(Boolean))];
    for (const month of months) {
      this.eventEmitter.emit('dashboard.refresh', { month });
    }
    return parList;
  }

  async findCompteRes(month: string): Promise<CompteRes[] | undefined> {
    const CompteRes = await this.CompteResModel.find({ month: month });
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return CompteRes;
    }
  }
  async findCompteResdash(month: string): Promise<CompteRes[] | undefined> {
    const CompteRes = await this.CompteResModel.find({ month: month }).populate(
      [
        {
          path: 'matricule',
          select: ['profileData', 'jobType', 'jobStatus'],
          model: 'User',
        },
      ],
    );
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return CompteRes;
    }
  }
  async findAllCompteRes(mat: string): Promise<CompteRes[] | undefined> {
    const CompteRes = await this.CompteResModel.find({ matricule: mat });
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return CompteRes;
    }
  }

  async getAllCompteRes(): Promise<CompteRes[] | undefined> {
    const CompteRes = await this.CompteResModel.find();
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return CompteRes;
    }
  }

  async getCompteResByMonth(month: string): Promise<CompteRes[]> {
    return this.CompteResModel.find({ month }).lean() as any;
  }

  async findCompteResById(id: string): Promise<CompteRes | undefined> {
    const CompteRes = await this.CompteResModel.findById({ _id: id });
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return CompteRes;
    }
  }

  async findUsersCompRes(user: any, CompteRes: any): Promise<any | undefined> {
    const carFelterd: any = CompteRes.filter((el: any) =>
      new Types.ObjectId(el.matricule._id).equals(user._id),
    );

    //[0]?.map((el: any) => ({ ...el, totalnb }))
    return {
      userId: user,
      CompResByUser: _.isEmpty(carFelterd) ? null : carFelterd[0],
    };
  }

  async findCompteResByFilter(filter: any): Promise<CompteRes[] | undefined> {
    const CompteRes = await this.CompteResModel.find({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
    }).populate([
      {
        path: 'matricule',
        model: 'User',
      },
    ]);
    if (!CompteRes) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      const usersData = await this.userService.findUsersMembers();

      let users = usersData;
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

      if (!_.isEmpty(filter?.usersType)) {
        users = users.filter((user: any) =>
          filter?.usersType?.includes(user?.jobStatus),
        );
      }

      if (!isEmpty(filter?.matricule)) {
        users = users.filter((el: any) =>
          new Types.ObjectId(filter?.matricule).equals(el._id),
        );
      }
      let result = [];
      if (users) {
        const arrayOfPromise = [];
        for (const el of users) {
          arrayOfPromise.push(this.findUsersCompRes(el, CompteRes));
        }

        await Promise.all(arrayOfPromise)
          .then((res) => {
            result = _.compact(res);

            if (!_.isEmpty(filter?.status)) {
              result = result.filter((el: any) =>
                filter?.status.includes(
                  !_.isNil(el?.CompResByUser) ? 'Found' : 'not Found',
                ),
              );
            }
          })
          .catch((err) => {
            throw new HttpException(
              'No CompRes is Found ',
              HttpStatus.NOT_FOUND,
            );
          });

        const sorted = _.sortBy(result, [
          function (o: any) {
            return String(o.userId?.profileData?.header?.username);
          },
        ]);
        const page = filter?.page ?? 1;
        const perPage = filter?.perPage ?? 0;
        if (perPage > 0) {
          const total = sorted.length;
          const start = (page - 1) * perPage;
          return { data: sorted.slice(start, start + perPage), total, page, perPage } as any;
        }
        return { data: sorted, total: sorted.length, page: 1, perPage: 0 } as any;
      } else {
        return { data: result, total: result.length, page: 1, perPage: 0 } as any;
      }
    }
  }

  async findAllPrevCompteResPortage(
    month: string,
  ): Promise<CompteRes[] | undefined> {
    let usersData = await this.userService.findUsersByType('portage');
    usersData = usersData.filter((user: any) => {
      if (
        (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
        moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
          moment(month, 'YYYY-MM'),
          'month',
        )
      ) {
        return true;
      } else {
        if (
          moment(month, 'YYYY-MM').isAfter(
            moment(user?.dateOfEnd, 'YYYY-MM-DD'),
            'month',
          ) ||
          moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
            moment(month, 'YYYY-MM'),
            'month',
          )
        ) {
          return false;
        } else return true;
      }
    });
    let result = [];
    if (usersData) {
      const arrayOfPromise = [];
      for (const el of usersData) {
        arrayOfPromise.push(
          this.findCompteResUserLatestFromCurrentMonth(el?._id, month),
        );
      }

      await Promise.all(arrayOfPromise)
        .then((res) => {
          result = _.compact(res.map((el) => el?.lastMonth));
        })
        .catch((err) => {
          throw new HttpException('No CompRes is Found ', HttpStatus.NOT_FOUND);
        });

      return result;
    } else {
      return result;
    }
  }

  async findCompteResUser(
    mat: string,
    month: string,
  ): Promise<CompteRes | undefined> {
    const CompteRes = await this.CompteResModel.findOne({
      matricule: mat,
      month: month,
    });
    return CompteRes;
  }

  async findCompteResUserLatest(mat: string): Promise<CompteRes | undefined> {
    const CompteRes = await this.CompteResModel.findOne(
      {
        matricule: mat,
      },
      {},
      { sort: { month: -1 } },
    );
    return CompteRes;
  }

  async getUserWithStatus(
    user: any,
    month: string,
    Invoices: any,
    VPs: any,
    allCompRes: any,
    allPO: any,
  ): Promise<any | undefined> {
    const CRA = await this.CRAService.getCurrentMonthNBDaysWorkedStatusByMonth(
      user._id,
      month,
    );
    const VP = VPs.filter(
      (el) =>
        new Types.ObjectId(el.user._id).equals(user._id) && el.date === month,
    )[0];

    const CompRes = allCompRes.filter(
      (el) =>
        new Types.ObjectId(el.matricule).equals(user._id) && el.month === month,
    )[0];

    const PO = allPO
      .filter((el) => new Types.ObjectId(el.consultant._id).equals(user._id))
      .find((po) =>
        // po?.status === 'validated' &&
        !isNil(po?.enddate) &&
        !isEmpty(po?.enddate) &&
        moment(po?.enddate, 'DD-MM-YYYY').isValid()
          ? moment(month).isSameOrBefore(
              moment(moment(po?.enddate, 'DD-MM-YYYY').format('YYYY-MM')),
            )
          : true,
      );

    let NF = null;
    let fact = null;
    try {
      NF = await this.noteFraisService.findNoteFraisByUserAndMonth(
        user._id,
        month,
      );
    } catch (err) {
      NF = null;
    }
    try {
      fact = Invoices.filter(
        (el: any) =>
          new Types.ObjectId(el.list[0]?.description?._id).equals(user._id) &&
          moment(
            el?.numFact
              ?.trim()
              .substring(
                el?.numFact?.trim().search(/\d/),
                4 + el?.numFact?.trim().search(/\d/),
              ) +
              '-' +
              el?.numFact
                ?.trim()
                .substring(
                  el?.numFact?.trim().search(/\d/) + 4,
                  6 + el?.numFact?.trim().search(/\d/),
                ),
            'YYYY-MM',
          ).format('YYYY-MM') === moment(month, 'YYYY-MM').format('YYYY-MM'),
      )[0];
    } catch (err) {
      fact = null;
    }

    let grouped_data: any = [];
    if (NF) {
      grouped_data = Object.keys(_.groupBy(NF, 'status'));
    }

    const x = _.chain(grouped_data).countBy();
    const y = x.toPairs().sortBy(1).reverse();

    const NFr = y.map((item) => {
      return {
        status: item[0],
        count: item[1],
      };
    });

    const diff = moment
      .duration(moment(PO?.enddate, 'DD-MM-YYYY').diff(moment()))
      .asDays();
    const diffValue = Math.abs(Math.round(diff));
    const isDue =
      !isNil(PO?.consultant?.dateOfEnd) &&
      !isEmpty(PO?.consultant?.dateOfEnd) &&
      moment().isAfter(moment(PO?.consultant?.dateOfEnd));

    return {
      user: user?.profileData,
      userId: user?._id,
      numberOfRelance: CRA?.numberOfRelance,
      allDataUser: user,
      CRA: { nbDays: CRA?.nbDays, status: CRA?.status?.toUpperCase() },
      VP: VP ? VP?.status?.toUpperCase() : 'NO VP FOUND',
      CompRes: CompRes
        ? `VALID - ${Number(CompRes?.SoldeCA).toFixed(2)} Euro`
        : 'NO CompRes FOUND',
      NF: !isEmpty(NF) ? NFr : 'NO NF FOUND',
      Fact: fact ? fact?.status?.toUpperCase() : 'NO FACT FOUND',
      PO: PO
        ? isDue
          ? 'Archived'.toUpperCase()
          : PO?.status !== 'Archived'
          ? diff <= 0
            ? 'Expired'.toUpperCase()
            : 'Valid'.toUpperCase()
          : 'Archived'.toUpperCase()
        : 'NO PO FOUND',
    };
  }

  async getUsersWorkingDays(filter: any): Promise<any | undefined> {
    const users = await this.userService.findUsers();
    if (users) {
      let userData = [];
      const arrayOfPromise = [];
      for (const el of users) {
        arrayOfPromise.push(
          this.CRAService.findNbDaysCRAByUserIdCompRes(el._id, filter.year),
        );
      }
      await Promise.all(arrayOfPromise)
        .then((res) => {
          userData = _.compact(res);
        });

      let res = userData;

      if (!isEmpty(filter?.searchTerm)) {
        res = res.filter((user) =>
          user?.user?.profileData?.header?.username
            ?.toLowerCase()
            ?.includes(filter?.searchTerm.toLowerCase()),
        );
      }

      if (!isEmpty(filter?.Fact)) {
        res = res.filter((user) => filter.Fact?.includes(user?.user?.jobType));
      }

      if (!isEmpty(filter?.userType)) {
        res = res.filter((user) =>
          filter.userType.includes(user?.user?.jobStatus),
        );
      }

      if (!isEmpty(filter?.CompanyVal)) {
        res = res.filter((user) =>
          filter.CompanyVal?.includes(user?.user?.client?.name),
        );
      }

      return res.filter((el) => !isNil(el.user) && !isEmpty(el.user));
    }
  }
  async getUsersWithStatus(month: string): Promise<any | undefined> {
    const usersData = await this.userService.findUsersMembers();
    const Invoices = await this.invoiceService.findInvoice();
    const VPs = await this.variableDePaieService.findVariableDePaie();
    const allCompRes = await this.getAllCompteRes();
    const allPO = await this.BCService.findAllBC();

    const users = usersData.filter((user: any) => {
      if (
        (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
        moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
          moment(month, 'YYYY-MM'),
          'month',
        )
      ) {
        return true;
      } else {
        if (
          moment().isAfter(moment(user?.dateOfEnd, 'YYYY-MM-DD'), 'month') ||
          moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
            moment(month, 'YYYY-MM'),
            'month',
          )
        ) {
          return false;
        } else return true;
      }
    });

    if (users) {
      let userData = [];
      const arrayOfPromise = [];
      for (const el of users) {
        arrayOfPromise.push(
          this.getUserWithStatus(el, month, Invoices, VPs, allCompRes, allPO),
        );
      }
      await Promise.all(arrayOfPromise)
        .then((res) => {
          userData = _.compact(res);
        });
      return userData;
    }
  }

  async AddCompResDash(month: string, type?: boolean): Promise<any> {
    const invoiceStats = await this.invoiceService.findInvoiceStatsByMonth(month);

    let marge: any = [];
    try {
      await this.invoiceService.findUserCompanyMargeAddinDashByMonth(month);
      marge = await this.dashService.findDashByMonth(month);
    } catch (err) {}

    let compteRes = [];
    if (type) {
      compteRes = await this.findAllPrevCompteResPortage(month);
    } else {
      const compteResResult = await this.findCompteResByFilter({
        month,
        consultant: '',
        matricule: '',
        usersType: ['portage'],
        status: [],
      });

      const compteResArray = Array.isArray(compteResResult) ? compteResResult : (compteResResult as any)?.data ?? [];
      compteRes = compteResArray.map((el: any) => el?.CompResByUser);
    }

    // compteRes = compteRes.filter(
    //   (el: any) => el.matricule.jobStatus === 'portage',
    // );

    // const compteRenduPRevious = await this.findAllPrevCompteResPortage();

    // compteRenduPRevious = compteRes.filter(
    //   (el: any) => el.matricule.jobStatus === 'portage',
    // );

    // const TSoldeCA = _.sumBy(compteRes, function (o: any) {
    //   return isNaN(Number(o?.SoldeCA)) ? 0 : Number(o?.SoldeCA);
    // });

    // const TprovisionUtil = _.sumBy(compteRes, function (o: any) {
    //   return isNaN(Number(o?.provisionUtil)) ? 0 : Number(o?.provisionUtil);
    // });

    // const TprovisionEpargn = _.sumBy(compteRes, function (o: any) {
    //   return isNaN(Number(o?.provisionEpargn)) ? 0 : Number(o?.provisionEpargn);
    // });

    // Fetch previous month's compteRendu to compute reserves as delta DESoldeCA
    const prevMonth = moment(month, 'YYYY-MM').subtract(1, 'month').format('YYYY-MM');
    let prevCompteRes: any[] = [];
    try {
      const prevResult = await this.findCompteResByFilter({
        month: prevMonth,
        consultant: '',
        matricule: '',
        usersType: ['portage'],
        status: [],
      });
      const prevArray = Array.isArray(prevResult) ? prevResult : (prevResult as any)?.data ?? [];
      prevCompteRes = prevArray.map((el: any) => el?.CompResByUser);
    } catch (_e) {}

    const total_Reserves = _.sumBy(compteRes, function (o: any) {
      if (isNaN(Number(o?.DESoldeCA))) return 0;
      if (type && moment(o.month, 'YYYY-MM').isBefore(moment(month, 'YYYY-MM'))) return 0;
      const prevRecord = prevCompteRes.find(
        (p: any) => String(p?.matricule) === String(o?.matricule),
      );
      const prevDESoldeCA = prevRecord ? Number(prevRecord?.DESoldeCA || 0) : 0;
      return Number(o?.DESoldeCA) - prevDESoldeCA;
    });
    // Number(TSoldeCA) - Number(TprovisionUtil) + Number(TprovisionEpargn);

    // const oldTotalreservesDE = _.sumBy(compteRenduPRevious, function (o: any) {
    //   return isNaN(Number(o?.DESoldeCA)) ? 0 : Number(o?.DESoldeCA);
    // });

    const TotalreservesDE = _.sumBy(compteRes, function (o: any) {
      return isNaN(Number(o?.DESoldeCA)) ? 0 : Number(o?.DESoldeCA);
    });

    //Number(oldTotalreservesDE ?? '0') + Number(total_Reserves ?? '0');

    // Frais pro : somme des NDF validées du mois
    const ndfValidated = await this.noteFraisService.findNoteFraisByMonthValid(month);
    const total_Frais_pro = _.sumBy(ndfValidated, (o: any) =>
      isNaN(Number(o?.amount)) ? 0 : Number(o?.amount),
    );

    const total_Marge_Reelle = _.sumBy(marge, (o: any) =>
      isNaN(Number(o?.Total)) ? 0 : Number(o?.Total),
    );
    const total_Marge_Brut = _.sumBy(marge, (o: any) =>
      isNaN(Number(o?.TotalMargeBrut)) ? 0 : Number(o?.TotalMargeBrut),
    );

    // Totaux factures calculés directement par l'aggregat MongoDB
    const { total_HT, total_TTC, total_TTC_Portage, total_TTC_Freelance, total_TTC_CDI } = invoiceStats;

    const dashCompResDTO = {
      year: moment(month, 'YYYY-MM').format('YYYY'),
      type: '',
      list: [
        {
          month,
          total_TTC: String(total_TTC),
          total_HT: String(total_HT),
          total_TTC_Portage: String(total_TTC_Portage),
          total_TTC_Freelance: String(total_TTC_Freelance),
          total_TTC_CDI: String(total_TTC_CDI),
          total_Marge: String(total_Marge_Reelle),
          total_Marge_Reelle: String(total_Marge_Reelle),
          total_Marge_Brut: String(total_Marge_Brut),
          total_Frais_pro: String(total_Frais_pro),
          total_Reserves: String(total_Reserves),
          total_Reserves_DE: String(TotalreservesDE),
        },
      ],
    };

    await this.dashCompResService.addOrUpdateDashCompRes(dashCompResDTO);

    return {
      month,
      total_TTC: String(total_TTC),
      total_HT: String(total_HT),
      total_TTC_Portage: String(total_TTC_Portage),
      total_TTC_Freelance: String(total_TTC_Freelance),
      total_TTC_CDI: String(total_TTC_CDI),
      total_Marge: String(total_Marge_Reelle),
      total_Marge_Reelle: String(total_Marge_Reelle),
      total_Marge_Brut: String(total_Marge_Brut),
      total_Frais_pro: String(total_Frais_pro),
      total_Reserves: String(total_Reserves),
      total_Reserves_DE: String(TotalreservesDE),
    };
  }
  async AddCompResDashAll(year: string): Promise<any> {
    const months = [
      `${year}-01`,
      `${year}-02`,
      `${year}-03`,
      `${year}-04`,
      `${year}-05`,
      `${year}-06`,
      `${year}-07`,
      `${year}-08`,
      `${year}-09`,
      `${year}-10`,
      `${year}-11`,
      `${year}-12`,
    ];
    const arrayOfPromiseToNafication = [];
    let resulta = [];
    for (const el of months) {
      arrayOfPromiseToNafication.push(this.AddCompResDash(el));
    }

    await Promise.all(arrayOfPromiseToNafication)
      .then((res: any) => {
        resulta = _.compact(res);
      });

    return resulta;
  }

  async startCroneDashCompRes() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`0 */3 * * *`, async () => {
      const month = moment().format('YYYY-MM');
      const monthOld = moment().subtract(1, 'month').format('YYYY-MM');

      await this.AddCompResDash(monthOld, true);
      await this.AddCompResDash(month);

      this.logger.verbose(
        `**************************************************************************************************************`,
      );

      this.logger.verbose(
        `RUNING CRONJOB COMPRES DASH SERVICE==== > ${moment().format(
          'YYYY-MM-DD',
        )}`,
      );
    });

    this.schedulerRegistry.addCronJob('DailyDashCompResUpdate', job);
    job.start();
  }
}
