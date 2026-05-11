import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { notifConfig, notifConfigDocument } from './notifConfig.schema';

import { notifConfigDto } from './notifConfigDTO';

@Injectable()
export class notifConfigService {
  constructor(
    @InjectModel('notifConfig')
    private readonly notifConfigModule: Model<notifConfigDocument>,
  ) {}

  async addorUpdatenotifConfig(notifConfigDto: notifConfigDto): Promise<any> {
    const oldVp = await this.notifConfigModule.findOne({
      user: notifConfigDto.user,
    });

    if (!oldVp) {
      try {
        const newnotifConfig = await this.notifConfigModule.create(
          notifConfigDto,
        );
        newnotifConfig.save();
        return newnotifConfig;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      const newnotifConfig = await this.notifConfigModule.findOneAndUpdate(
        { user: notifConfigDto.user },
        {
          listNotificationModule: notifConfigDto.listNotificationModule,
          listEmailModule: notifConfigDto.listEmailModule,
        },
        { new: true },
      );
      newnotifConfig.save();

      return newnotifConfig;
    }
  }

  async findnotifConfigByUserId(id: string): Promise<any | undefined> {
    const notifConfigs = await this.notifConfigModule
      .findOne({
        user: id,
      })
      .populate([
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
    if (!notifConfigs) {
      throw new HttpException(
        'No notifConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return notifConfigs;
    }
  }

  async findnotifConfig(): Promise<notifConfig[] | undefined> {
    const notifConfigs = await this.notifConfigModule.find().populate([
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
    if (!notifConfigs) {
      throw new HttpException(
        'No notifConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return notifConfigs;
    }
  }
  async findnotifConfigById(id: string): Promise<notifConfig | undefined> {
    const notifConfigs = await this.notifConfigModule.findById(id).populate([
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
    if (!notifConfigs) {
      throw new HttpException(
        'No notifConfigs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return notifConfigs;
    }
  }
}
