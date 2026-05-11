import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import {
  VariableDePaie,
  VariableDePaieDocument,
} from './variableDePaie.schema';

import * as moment from 'moment';
import { VariableDePaieDto } from './variableDePaieDTO';
import { UserService } from 'src/user/user.service';
import { NotificationService } from 'src/notification/notification.service';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { isEmpty, isNil, sortBy } from 'lodash';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class VariableDePaieService {
  constructor(
    @InjectModel('VariableDePaie')
    private readonly VariableDePaieModule: Model<VariableDePaieDocument>,
    private readonly userService: UserService,
    private readonly notificationService: NotificationService,
    private readonly SocketGateway: SocketGateway,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async UpdateVariableDePaie(
    id: string,
    VariableDePaieDto: VariableDePaieDto,
  ): Promise<any> {
    const vp = await this.VariableDePaieModule.findById(id);

    const newVariableDePaie = await this.VariableDePaieModule.findByIdAndUpdate(
      id,
      {
        'TJM.value': VariableDePaieDto?.TJM?.value,
        'TJM.exportable': VariableDePaieDto?.TJM?.exportable,

        'NBFact.value': VariableDePaieDto?.NBFact?.value,
        'NBFact.exportable': VariableDePaieDto?.NBFact?.exportable,

        'NBTra.value': VariableDePaieDto?.NBTra?.value,
        'NBTra.exportable': VariableDePaieDto?.NBTra?.exportable,

        'CA.value': VariableDePaieDto?.CA?.value,
        'CA.exportable': VariableDePaieDto?.CA?.exportable,

        'utilResDays.value': VariableDePaieDto?.utilResDays?.value,
        'utilResDays.exportable': VariableDePaieDto?.utilResDays?.exportable,

        'utilRes.value': VariableDePaieDto?.utilRes?.value,
        'utilRes.exportable': VariableDePaieDto?.utilRes?.exportable,

        'fraisGestion.value': VariableDePaieDto?.fraisGestion?.value,
        'fraisGestion.exportable': VariableDePaieDto?.fraisGestion?.exportable,

        'tauxCharge.value': VariableDePaieDto?.tauxCharge?.value,
        'tauxCharge.exportable': VariableDePaieDto?.tauxCharge?.exportable,

        'indemniteRepas.value': VariableDePaieDto?.indemniteRepas?.value,
        'indemniteRepas.exportable':
          VariableDePaieDto?.indemniteRepas?.exportable,

        'totalindemniteRepas.value':
          VariableDePaieDto?.totalindemniteRepas?.value,
        'totalindemniteRepas.exportable':
          VariableDePaieDto?.totalindemniteRepas?.exportable,

        'grandDeplacement.value': VariableDePaieDto?.grandDeplacement?.value,
        'grandDeplacement.exportable':
          VariableDePaieDto?.grandDeplacement?.exportable,

        'NbdaysgrandDeplacement.value':
          VariableDePaieDto?.NbdaysgrandDeplacement?.value,
        'NbdaysgrandDeplacement.exportable':
          VariableDePaieDto?.NbdaysgrandDeplacement?.exportable,

        'passNavigo.value': VariableDePaieDto?.passNavigo?.value,
        'passNavigo.exportable': VariableDePaieDto?.passNavigo?.exportable,

        'indemnitesKilometriques.value':
          VariableDePaieDto?.indemnitesKilometriques?.value,
        'indemnitesKilometriques.exportable':
          VariableDePaieDto?.indemnitesKilometriques?.exportable,

        'ticketscadeaux.value':
          VariableDePaieDto?.ticketscadeaux?.value || vp?.ticketscadeaux?.value,
        'ticketscadeaux.exportable':
          VariableDePaieDto?.ticketscadeaux?.exportable ||
          vp?.ticketscadeaux?.exportable,

        'fraissurjustificatifs.value':
          VariableDePaieDto?.fraissurjustificatifs?.value,
        'fraissurjustificatifs.exportable':
          VariableDePaieDto?.fraissurjustificatifs?.exportable,

        'mutuelle.value': VariableDePaieDto?.mutuelle?.value,
        'mutuelle.exportable': VariableDePaieDto?.mutuelle?.exportable,

        'totaldesFrais.value': VariableDePaieDto?.totaldesFrais?.value,
        'totaldesFrais.exportable':
          VariableDePaieDto?.totaldesFrais?.exportable,

        'Reservesuplementaire.value':
          VariableDePaieDto?.Reservesuplementaire?.value,
        'Reservesuplementaire.exportable':
          VariableDePaieDto?.Reservesuplementaire?.exportable,

        'indemniteteletravail.value':
          VariableDePaieDto?.indemniteteletravail?.value,
        'indemniteteletravail.exportable':
          VariableDePaieDto?.indemniteteletravail?.exportable,

        'SB.value': VariableDePaieDto?.SB?.value,
        'SB.exportable': VariableDePaieDto?.SB?.exportable,

        'wawashi.value': VariableDePaieDto?.wawashi?.value,
        'wawashi.exportable': VariableDePaieDto?.wawashi?.exportable,

        'congessanssoldes.value': VariableDePaieDto?.congessanssoldes?.value,
        'congessanssoldes.exportable':
          VariableDePaieDto?.congessanssoldes?.exportable,

        'congespayes.value': VariableDePaieDto?.congespayes?.value,
        'congespayes.exportable': VariableDePaieDto?.congespayes?.exportable,

        'commentaires.value': VariableDePaieDto?.commentaires?.value,
        'commentaires.exportable': VariableDePaieDto?.commentaires?.exportable,

        'HNO.value': VariableDePaieDto?.HNO?.value,
        'HNO.exportable': VariableDePaieDto?.HNO?.exportable,

        'cooptation.value': VariableDePaieDto?.cooptation?.value,
        'cooptation.exportable': VariableDePaieDto?.cooptation?.exportable,

        date: VariableDePaieDto?.date,
        status: VariableDePaieDto?.status || 'done',

        sendpaymentdate: VariableDePaieDto?.sendpaymentdate,
        sendpaymentstatus: VariableDePaieDto?.sendpaymentstatus,

        updatedate: moment().format('MMMM Do, YYYY, h:mma'),
        validatedate:
          VariableDePaieDto?.status === 'done'
            ? moment().format('MMMM Do, YYYY, h:mma')
            : '',
      },
    );

    if (vp?.date) this.eventEmitter.emit('dashboard.refresh', { month: vp.date });

    return newVariableDePaie;
  }
  async UpdateVariableDePaieFrais(NoteFrais: any): Promise<any> {
    const VariableDePaieDto = await this.VariableDePaieModule.findOne({
      user: NoteFrais.userId._id,
      date: NoteFrais.month,
    });

    const OldindemnitesKilometriques = Number(
      VariableDePaieDto?.indemnitesKilometriques?.value,
    );
    let NewindemnitesKilometriques = 0;

    const Oldfraissurjustificatifs =
      VariableDePaieDto?.fraissurjustificatifs?.value;
    let Newfraissurjustificatifs = 0;

    if (NoteFrais.type === 'INDEMNITEKM') {
      NewindemnitesKilometriques =
        Number(OldindemnitesKilometriques) + Number(NoteFrais.amount);
      Newfraissurjustificatifs = Number(Oldfraissurjustificatifs);
    } else {
      Newfraissurjustificatifs =
        Number(Oldfraissurjustificatifs) + Number(NoteFrais.amount);
      NewindemnitesKilometriques = Number(OldindemnitesKilometriques);
    }

    const newVariableDePaie = await this.VariableDePaieModule.findByIdAndUpdate(
      VariableDePaieDto?._id,
      {
        'TJM.value': VariableDePaieDto?.TJM?.value,
        'TJM.exportable': VariableDePaieDto?.TJM?.exportable,

        'NBFact.value': VariableDePaieDto?.NBFact?.value,
        'NBFact.exportable': VariableDePaieDto?.NBFact?.exportable,

        'NBTra.value': VariableDePaieDto?.NBTra?.value,
        'NBTra.exportable': VariableDePaieDto?.NBTra?.exportable,

        'CA.value': VariableDePaieDto?.CA?.value,
        'CA.exportable': VariableDePaieDto?.CA?.exportable,

        'utilResDays.value': VariableDePaieDto?.utilResDays?.value,
        'utilResDays.exportable': VariableDePaieDto?.utilResDays?.exportable,

        'utilRes.value': VariableDePaieDto?.utilRes?.value,
        'utilRes.exportable': VariableDePaieDto?.utilRes?.exportable,

        'fraisGestion.value': VariableDePaieDto?.fraisGestion?.value,
        'fraisGestion.exportable': VariableDePaieDto?.fraisGestion?.exportable,

        'tauxCharge.value': VariableDePaieDto?.tauxCharge?.value,
        'tauxCharge.exportable': VariableDePaieDto?.tauxCharge?.exportable,

        'indemniteRepas.value': VariableDePaieDto?.indemniteRepas?.value,
        'indemniteRepas.exportable':
          VariableDePaieDto?.indemniteRepas?.exportable,

        'totalindemniteRepas.value':
          VariableDePaieDto?.totalindemniteRepas?.value,

        'totalindemniteRepas.exportable':
          VariableDePaieDto?.totalindemniteRepas?.exportable,

        'indemniteteletravail.value':
          VariableDePaieDto?.indemniteteletravail?.value,

        'indemniteteletravail.exportable':
          VariableDePaieDto?.indemniteteletravail?.exportable,

        'grandDeplacement.value': VariableDePaieDto?.grandDeplacement?.value,
        'grandDeplacement.exportable':
          VariableDePaieDto?.grandDeplacement?.exportable,

        'NbdaysgrandDeplacement.value':
          VariableDePaieDto?.NbdaysgrandDeplacement?.value,
        'NbdaysgrandDeplacement.exportable':
          VariableDePaieDto?.NbdaysgrandDeplacement?.exportable,

        'passNavigo.value': VariableDePaieDto?.passNavigo?.value,
        'passNavigo.exportable': VariableDePaieDto?.passNavigo?.exportable,

        'indemnitesKilometriques.value': NewindemnitesKilometriques,
        'indemnitesKilometriques.exportable':
          VariableDePaieDto?.indemnitesKilometriques?.exportable,

        'ticketscadeaux.value': VariableDePaieDto?.ticketscadeaux?.value,
        'ticketscadeaux.exportable':
          VariableDePaieDto?.ticketscadeaux?.exportable,

        'fraissurjustificatifs.value': Newfraissurjustificatifs,
        'fraissurjustificatifs.exportable':
          VariableDePaieDto?.fraissurjustificatifs?.exportable,

        'mutuelle.value': VariableDePaieDto?.mutuelle?.value,
        'mutuelle.exportable': VariableDePaieDto?.mutuelle?.exportable,

        'wawashi.value': VariableDePaieDto?.wawashi?.value,
        'wawashi.exportable': VariableDePaieDto?.wawashi?.exportable,

        'cooptation.value': VariableDePaieDto?.cooptation?.value,
        'cooptation.exportable': VariableDePaieDto?.cooptation?.exportable,

        sendpaymentdate: VariableDePaieDto?.sendpaymentdate,
        sendpaymentstatus: VariableDePaieDto?.sendpaymentstatus,

        'totaldesFrais.value': String(
          Number(
            Number(VariableDePaieDto?.indemniteRepas?.value) *
              Number(Math.floor(Number(VariableDePaieDto?.NBTra?.value))) +
              Number(VariableDePaieDto?.grandDeplacement?.value || '0') +
              Number(VariableDePaieDto?.passNavigo?.value || '0') +
              Number(VariableDePaieDto?.indemniteteletravail?.value || '0') +
              Number(NewindemnitesKilometriques || '0') +
              Number(Newfraissurjustificatifs || '0'),
          ).toFixed(2),
        ),
        'totaldesFrais.exportable':
          VariableDePaieDto?.totaldesFrais?.exportable,

        'Reservesuplementaire.value':
          VariableDePaieDto?.Reservesuplementaire?.value,
        'Reservesuplementaire.exportable':
          VariableDePaieDto?.Reservesuplementaire?.exportable,

        'SB.value': String(
          NoteFrais.userId.jobStatus === 'portage'
            ? Number(
                (Number(
                  Number(VariableDePaieDto?.NBFact?.value) *
                    Number(VariableDePaieDto?.TJM?.value || '0') +
                    Number(VariableDePaieDto?.HNO?.value ?? '0'),
                ) + //CA
                  Number(VariableDePaieDto?.utilRes?.value || '0') -
                  (Number(VariableDePaieDto?.fraisGestion?.value) *
                    Number(
                      Number(VariableDePaieDto?.NBFact?.value) *
                        Number(VariableDePaieDto?.TJM?.value) || '0',
                    )) /
                    100 -
                  (Number(VariableDePaieDto?.indemniteRepas?.value) *
                    Number(
                      Math.floor(
                        Number(VariableDePaieDto?.NBTra?.value || '0'),
                      ),
                    ) +
                    Number(VariableDePaieDto?.grandDeplacement?.value || '0') +
                    Number(VariableDePaieDto?.passNavigo?.value || '0') +
                    Number(NewindemnitesKilometriques || '0') +
                    Number(
                      VariableDePaieDto?.indemniteteletravail?.value || '0',
                    ) +
                    Number(Newfraissurjustificatifs || '0') +
                    Number(
                      VariableDePaieDto?.Reservesuplementaire?.value || '0',
                    ) +
                    Number(
                      VariableDePaieDto?.wawashi?.value
                        ? VariableDePaieDto?.ticketscadeaux?.value
                        : 0 || '0',
                    ))) /
                  Number(VariableDePaieDto?.tauxCharge?.value || '0'),
              ).toFixed(2)
            : NoteFrais.userId.jobStatus === 'CDI'
            ? VariableDePaieDto?.SB?.value
            : 0,
        ),

        'SB.exportable': VariableDePaieDto?.SB?.exportable,

        'congessanssoldes.value': VariableDePaieDto?.congessanssoldes?.value,
        'congessanssoldes.exportable':
          VariableDePaieDto?.congessanssoldes?.exportable,

        'congespayes.value': VariableDePaieDto?.congespayes?.value,
        'congespayes.exportable': VariableDePaieDto?.congespayes?.exportable,

        'commentaires.value': VariableDePaieDto?.commentaires?.value,
        'commentaires.exportable': VariableDePaieDto?.commentaires?.exportable,
        'HNO.value': VariableDePaieDto?.HNO?.value,
        'HNO.exportable': VariableDePaieDto?.HNO?.exportable,
        date: VariableDePaieDto?.date,
        status: VariableDePaieDto?.status || 'done',
        updatedate: moment().format('MMMM Do, YYYY, h:mma'),
        validatedate:
          VariableDePaieDto?.status === 'done'
            ? moment().format('MMMM Do, YYYY, h:mma')
            : '',
      },
    );

    if (NoteFrais?.month) this.eventEmitter.emit('dashboard.refresh', { month: NoteFrais.month });

    return newVariableDePaie;
  }
  async BackUp(data: any): Promise<any | undefined> {
    await this.VariableDePaieModule.deleteMany();
    const res = await this.VariableDePaieModule.insertMany(JSON.parse(data));
    return res;
  }
  async addVariableDePaie(VariableDePaieDto: any): Promise<any> {
    const oldVp = await this.VariableDePaieModule.findOne({
      user: VariableDePaieDto?.user,
      date: VariableDePaieDto?.date,
    });

    if (!oldVp) {
      try {
        const newVariableDePaie = await this.VariableDePaieModule.create({
          ...VariableDePaieDto,
          date: VariableDePaieDto?.date,
          updatedate: moment().format('MMMM Do, YYYY, h:mma'),
          validatedate:
            VariableDePaieDto?.status === 'done'
              ? moment().format('MMMM Do, YYYY, h:mma')
              : '',
        });
        newVariableDePaie.save();

        if (VariableDePaieDto?.date) this.eventEmitter.emit('dashboard.refresh', { month: VariableDePaieDto.date });

        return newVariableDePaie;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      const newVariableDePaie = await this.UpdateVariableDePaie(
        oldVp._id,
        VariableDePaieDto,
      );

      return newVariableDePaie;

      // throw new HttpException(
      //   ' VariableDePaies is Already exist for  this User ',
      //   HttpStatus.NOT_FOUND,
      // );
    }
  }
  async UpdateVariableDePaieStatus(id: string, status: string): Promise<any> {
    const newVariableDePaie = await this.VariableDePaieModule.findByIdAndUpdate(
      id,
      {
        status: status,
        updatedate: moment().format('MMMM Do, YYYY, h:mma'),
        validatedate:
          status === 'done' ? moment().format('MMMM Do, YYYY, h:mma') : '',
      },
    );

    return newVariableDePaie;
  }
  async UpdateVariableDePaieSentStatus(
    id: string,
    status: string,
  ): Promise<any> {
    const newVariableDePaie = await this.VariableDePaieModule.findByIdAndUpdate(
      id,
      {
        sendpaymentstatus: status,
        sendpaymentdate: moment().format('MMMM Do, YYYY, h:mma'),
      },
    );

    return newVariableDePaie;
  }
  async DeleteVariableDePaie(id: string): Promise<any> {
    const newVariableDePaie = await this.VariableDePaieModule.findByIdAndDelete(
      id,
    );

    if ((newVariableDePaie as any)?.date) this.eventEmitter.emit('dashboard.refresh', { month: (newVariableDePaie as any).date });

    return newVariableDePaie;
  }
  async deleteManyVariableDePaie(month: string): Promise<any> {
    const newVariableDePaie = await this.VariableDePaieModule.deleteMany({
      date: month,
    });

    if (month) this.eventEmitter.emit('dashboard.refresh', { month });

    return newVariableDePaie;
  }
  async findVariableDePaieByUserId(
    id: string,
  ): Promise<VariableDePaie | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.find({
      user: id,
    }).populate([
      {
        path: 'user',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
        ],
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies[0];
    }
  }
  async findVariableDePaieByUserIdAndMonth(
    id: string,
    month: string,
  ): Promise<VariableDePaie | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.find({
      user: id,
      date: month,
    }).populate([
      {
        path: 'user',
        select: [
          'jobType',
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
        ],
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies[0];
    }
  }
  async getVariableDePaieByUserIdAndMonthValid(
    id: string,
    month: string,
  ): Promise<VariableDePaie | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.find({
      user: id,
      date: month,
      status: 'done',
    }).populate([
      {
        path: 'user',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
        ],
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies[0];
    }
  }

  async getVariableDePaieByMonth(
    month: string,
  ): Promise<VariableDePaie | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.find({
      date: month,
    }).populate([
      {
        path: 'user',
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies[0];
    }
  }

  async findVariableDePaie(): Promise<VariableDePaie[] | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.find().populate([
      {
        path: 'user',
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies;
    }
  }
  async findVariableDePaieByFilter(
    filter: any,
  ): Promise<VariableDePaie[] | undefined> {
    const objectFilter = {
      date: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      // requested: true,
    };
    // if (!isEmpty(filter?.status) && !isNil(filter?.status)) {
    //   Object.assign(objectFilter, { status: filter.status });
    // }
    const VariableDePaies = await this.VariableDePaieModule.find(
      objectFilter,
    ).populate([
      {
        path: 'user',
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      let variableDePaiesFiltred = VariableDePaies;


      if (!isEmpty(filter?.consultant)) {
        variableDePaiesFiltred = variableDePaiesFiltred.filter((el: any) =>
          el?.user?.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.consultant?.toLowerCase()),
        );
      }

      if (!isEmpty(filter?.status)) {
        variableDePaiesFiltred = variableDePaiesFiltred.filter((el: any) =>
          filter?.status.includes(el.status),
        );
      }

      if (!isEmpty(filter?.statusSent)) {
        variableDePaiesFiltred = variableDePaiesFiltred.filter((el: any) =>
          filter?.statusSent.includes(el.sendpaymentstatus),
        );
      }

      const sorted = sortBy(variableDePaiesFiltred, [
        function (o: any) {
          return String(o?.user?.profileData?.header?.username);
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
    }
  }
  async findVariableDePaieById(
    id: string,
  ): Promise<VariableDePaie | undefined> {
    const VariableDePaies = await this.VariableDePaieModule.findById(
      id,
    ).populate([
      {
        path: 'user',
      },
    ]);
    if (!VariableDePaies) {
      throw new HttpException(
        'No VariableDePaies Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return VariableDePaies;
    }
  }
}
