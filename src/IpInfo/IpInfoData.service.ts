import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { IpInfoData, IpInfoDataDocument } from './IpInfoData.schema';

import * as moment from 'moment';
import { IpInfo } from './IpInfoDataDTO';
import { UserService } from 'src/user/user.service';
import {
  notification,
  notificationDocument,
} from '../notification/notification.schema';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { isEmpty, isNil } from 'lodash';

@Injectable()
export class IpInfoDataService {
  constructor(
    @InjectModel('IpInfoData')
    private readonly IpInfoDataModule: Model<IpInfoDataDocument>,
  ) {}

  async addIpInfoData(IpInfoDataDto: IpInfo): Promise<any> {
    const newIpInfoData = await this.IpInfoDataModule.create({
      IpInfo: IpInfoDataDto,
    });
    return newIpInfoData.save();
  }
  async findIpInfoDatabycriteria({
    limit,
    userId,
  }: {
    limit: number;
    userId: string;
  }): Promise<IpInfoData[] | undefined> {
    const filterUserId = !isEmpty(userId) && !isNil(userId) ? userId : null;
    const Company = await this.IpInfoDataModule.find({
      'IpInfo.userId': {
        $regex: `${filterUserId ?? ''}.*`,
        $options: 'i',
      },
    })
      .populate([
        {
          path: 'IpInfo.userId',
          model: 'User',
          select: 'profileData',
        },
      ])
      .limit(limit);
    if (!Company) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Company;
    }
  }
}
