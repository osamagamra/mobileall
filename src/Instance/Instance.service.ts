import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { Instance, InstanceDocument } from './Instance.schema';

import * as moment from 'moment';
import { InstanceDto } from './InstanceDTO';
import { UserService } from 'src/user/user.service';
import {
  notification,
  notificationDocument,
} from '../notification/notification.schema';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { ParListService } from 'src/configuration/parListSelect/parList.service';
import { GlobalVarService } from 'src/configuration/globalVariableSettings/globalVar.service';
import { BaremeKMService } from 'src/BaremeKM/BaremeKM.service';
import { InvoiceSettingsService } from 'src/configuration/InvoiceSettings/invoiceSettings.service';
import { EmailService } from 'src/emails/email.service';

@Injectable()
export class InstanceService {
  constructor(
    @InjectModel('Instance')
    private readonly InstanceModule: Model<InstanceDocument>,
    private readonly userService: UserService,
    private readonly parlistService: ParListService,
    private readonly globalVarService: GlobalVarService,
    private readonly baremeKMService: BaremeKMService,
    private readonly emailService: EmailService,
    private readonly invoiceSettingsService: InvoiceSettingsService,
    @InjectModel('Notification')
    private readonly NotificationModule: Model<notificationDocument>,
    private readonly SocketGateway: SocketGateway,
  ) {}

  async addInstance(InstanceDto: InstanceDto): Promise<any> {
    const oldVp = await this.InstanceModule.findOne({
      name: InstanceDto.name,
      email: InstanceDto.email,
    });
    if (!oldVp) {
      try {
        const newInstance = await this.InstanceModule.create(InstanceDto);
        newInstance.save();

        if (newInstance?._id) {
          // add user
          const user = {
            profileData: {
              header: {
                avatar: '',
                username: InstanceDto.name,
                designation: `Super Admin ${InstanceDto.name}`,
                coverImg: '',
                contact: InstanceDto.phone,
              },
              userAbout: {
                about: '',
                joined: '',
                lives: 'NONE',
                code_postale: '',
                pays: '',
                ville: '',
                website: '',
                email: InstanceDto.email,
              },
              cvfile: '',
              landingurl: '',
              role: 'admin',
              roleLabel: 'admin',
              TJM: 0,
              factTJM: 0,
            },
            ability: InstanceDto.ability,
            client: null,
            password: InstanceDto?.password,
            linkedUsers: [],
            admin: null,
            firstLogin: false,
            changePass: false,
            structure: '',
            factType: 'manual',
            instanceId: newInstance?._id,
          };
          this.userService.addFileUser(user);
          // dup parmist
          this.parlistService.DupParList(newInstance?._id);
          // dup global
          this.globalVarService.DupglobalVar(newInstance?._id);
          // dup parKm
          this.baremeKMService.DupBaremeKM(newInstance?._id);
          // add invoiceSet
          this.invoiceSettingsService.saveinvoiceSettings({
            ...InstanceDto.objects.invoiceSettings,
            instanceId: newInstance?._id,
          });
          // dup Email temp
          this.emailService.DupEmailConfig(newInstance?._id);
        }
        // return newInstance;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'Config is Already Exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  //test
  async UpdateInstance(id: string, InstanceDto: InstanceDto): Promise<any> {
    const newInstance = await this.InstanceModule.findByIdAndUpdate(id, {
      name: InstanceDto.name,
      desc: InstanceDto.desc,
      email: InstanceDto.email,
      phone: InstanceDto.phone,
      ability: InstanceDto.ability,
    });

    return newInstance;
  }

  async findInstance(): Promise<Instance[] | undefined> {
    const Instances = await this.InstanceModule.find();
    if (!Instances) {
      throw new HttpException(
        'No Instances Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Instances;
    }
  }

  async findInstanceByTitle(filter: any): Promise<Instance[] | undefined> {
    const Instances = await this.InstanceModule.find({
      name: {
        $regex: `.*${filter?.title ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!Instances) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Instances;
    }
  }

  async DeleteInstance(id: string): Promise<Instance | undefined> {
    const variableDePaie = await this.InstanceModule.findOneAndDelete({
      _id: id,
    });
    if (!variableDePaie) {
      throw new HttpException(
        'variableDePaie Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return variableDePaie;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.InstanceModule.deleteMany();
    const parList = await this.InstanceModule.insertMany(JSON.parse(data));
    return parList;
  }
}
