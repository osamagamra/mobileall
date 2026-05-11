import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import {
  variableDePaieConfig,
  variableDePaieConfigDocument,
} from './variableDePaieConfig.schema';
import {
  VariableDePaie,
  VariableDePaieDocument,
} from '../variableDePaie/variableDePaie.schema';

import * as moment from 'moment';
import { variableDePaieConfigDto } from './variableDePaieConfigDTO';
import { UserService } from 'src/user/user.service';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class variableDePaieConfigService {
  constructor(
    @InjectModel('variableDePaieConfig')
    private readonly variableDePaieConfigModule: Model<variableDePaieConfigDocument>,
    private readonly userService: UserService,
    @InjectModel('VariableDePaie')
    private readonly VariableDePaieModule: Model<VariableDePaieDocument>,
    private readonly SocketGateway: SocketGateway,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async addvariableDePaieConfig(
    variableDePaieConfigDto: variableDePaieConfigDto,
  ): Promise<any> {
    const oldVp = await this.variableDePaieConfigModule.findOne({
      user: variableDePaieConfigDto.user,
    });
    if (!oldVp) {
      try {
        const newvariableDePaieConfig =
          await this.variableDePaieConfigModule.create({
            ...variableDePaieConfigDto,
            date: moment().format('MMMM Do, YYYY, h:mma'),
          });
        newvariableDePaieConfig.save();
        this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });

        return newvariableDePaieConfig;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        ' VariableDePaies Config is Already exist for  this User ',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async UpdatevariableDePaieConfig(
    id: string,
    variableDePaieConfigDto: variableDePaieConfigDto,
  ): Promise<any> {
    const updateFields: any = {
      user: variableDePaieConfigDto.user,
      date: moment().format('MMMM Do, YYYY, h:mma'),
    };
    const vpFields = [
      'fraisGestion',
      'tauxCharge',
      'indemniteRepas',
      'grandDeplacement',
      'passNavigo',
      'mutuelle',
      'indemniteteletravail',
      'salairefixe',
      'wawashi',
    ];
    for (const field of vpFields) {
      if (variableDePaieConfigDto[field] !== undefined) {
        updateFields[`${field}.value`] = variableDePaieConfigDto[field].value;
        updateFields[`${field}.exportable`] = variableDePaieConfigDto[field].exportable;
      }
    }

    const newvariableDePaieConfig =
      await this.variableDePaieConfigModule.findByIdAndUpdate(id, updateFields);

    // Propager les champs modifiés vers le variableDePaie du mois courant
    // (si la fiche existe et n'est pas encore validée ni envoyée en paiement)
    try {
      const curMonthStr = moment().format('YYYY-MM');
      const currentVP = await this.VariableDePaieModule.findOne({
        user: variableDePaieConfigDto.user,
        date: curMonthStr,
      });

      if (
        currentVP &&
        currentVP.status !== 'done' &&
        currentVP.sendpaymentstatus !== 'sent'
      ) {
        const vpPatch: any = {};
        for (const field of vpFields) {
          if (variableDePaieConfigDto[field] !== undefined) {
            vpPatch[`${field}.value`] = variableDePaieConfigDto[field].value;
            vpPatch[`${field}.exportable`] = variableDePaieConfigDto[field].exportable;
          }
        }
        if (Object.keys(vpPatch).length > 0) {
          await this.VariableDePaieModule.findByIdAndUpdate(currentVP._id, vpPatch);
        }
      }
    } catch (_) {
      // Non-bloquant : ne pas faire échouer la requête principale
    }

    const curMonth = moment().format('YYYY-MM');
    const prevMonth = moment().subtract(1, 'month').format('YYYY-MM');
    this.eventEmitter.emit('dashboard.refresh', { month: curMonth });
    this.eventEmitter.emit('dashboard.refresh', { month: prevMonth });

    return newvariableDePaieConfig;
  }

  async UpdatevariableDePaieConfigStatus(
    id: string,
    status: string,
    userId: string,
  ): Promise<any> {
    const newvariableDePaieConfig =
      await this.variableDePaieConfigModule.findByIdAndUpdate(id, {
        status: status,
        date: moment().format('MMMM Do, YYYY, h:mma'),
      });

    return newvariableDePaieConfig;
  }

  async findvariableDePaieConfigByUserId(
    id: string,
  ): Promise<variableDePaieConfig | undefined> {
    const variableDePaieConfigs = await this.variableDePaieConfigModule
      .findOne({
        user: id,
      })
      .populate([
        {
          path: 'user',
        },
      ]);
    if (!variableDePaieConfigs) {
      throw new HttpException(
        'No variableDePaieConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return variableDePaieConfigs;
    }
  }

  /** Version légère pour les calculs de marge — sans populate user complet */
  async findvariableDePaieConfigLean(): Promise<any[]> {
    return this.variableDePaieConfigModule
      .find()
      .select('user fraisGestion')
      .lean() as any;
  }

  async findvariableDePaieConfig(): Promise<
    variableDePaieConfig[] | undefined
  > {
    const variableDePaieConfigs = await this.variableDePaieConfigModule
      .find()
      .populate([
        {
          path: 'user',
        },
      ]);
    if (!variableDePaieConfigs) {
      throw new HttpException(
        'No variableDePaieConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return variableDePaieConfigs;
    }
  }
  async findvariableDePaieConfigById(
    id: string,
  ): Promise<variableDePaieConfig | undefined> {
    const variableDePaieConfigs = await this.variableDePaieConfigModule
      .findById(id)
      .populate([
        {
          path: 'user',
        },
      ]);
    if (!variableDePaieConfigs) {
      throw new HttpException(
        'No variableDePaieConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return variableDePaieConfigs;
    }
  }
  async DeletevariableDePaieConfig(
    id: string,
  ): Promise<variableDePaieConfig | undefined> {
    const variableDePaie =
      await this.variableDePaieConfigModule.findOneAndDelete({
        _id: id,
      });
    if (!variableDePaie) {
      throw new HttpException(
        'variableDePaie Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const curMonth = moment().format('YYYY-MM');
      const prevMonth = moment().subtract(1, 'month').format('YYYY-MM');
      this.eventEmitter.emit('dashboard.refresh', { month: curMonth });
      this.eventEmitter.emit('dashboard.refresh', { month: prevMonth });
      return variableDePaie;
    }
  }
  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.variableDePaieConfigModule.deleteMany();
    const parList = await this.variableDePaieConfigModule.insertMany(
      JSON.parse(data),
    );
    const curMonth = moment().format('YYYY-MM');
    const prevMonth = moment().subtract(1, 'month').format('YYYY-MM');
    this.eventEmitter.emit('dashboard.refresh', { month: curMonth });
    this.eventEmitter.emit('dashboard.refresh', { month: prevMonth });
    return parList;
  }
}
