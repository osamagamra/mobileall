import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { feedBack, feedBackDocument } from './feedBack.schema';
import { CreatefeedBackDTO } from './dtos/feedBack-dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as fs from 'fs';
import * as pdf from 'pdf-parse';
import { isEmpty, isNil } from 'lodash';
import * as _ from 'lodash';
import * as WordExtractor from 'word-extractor';
import { OfferDocument } from 'src/offer/offer.schema';
import * as moment from 'moment';
import { UserService } from 'src/user/user.service';
import { NotificationService } from 'src/notification/notification.service';

@Injectable()
export class feedBackService {
  constructor(
    @InjectModel('feedBack')
    private readonly feedBackModule: Model<feedBackDocument>,
    private userService: UserService,
    private readonly notificationService: NotificationService,
  ) {}

  async addfeedBack(
    createfeedBackDTO: CreatefeedBackDTO,
    user: string,
  ): Promise<any> {
    const newFeed = await this.feedBackModule.create({
      userId: user,
      feedback: createfeedBackDTO.feedback,
      file: createfeedBackDTO?.file,
      response: createfeedBackDTO.response,
    });
    await newFeed.populate({ path: 'userId', select: 'profileData name' });
    const populatedUser = newFeed.userId as any;
    const userName =
      populatedUser?.profileData?.header?.username ||
      populatedUser?.profileData?.header?.fullName ||
      populatedUser?.name ||
      'Consultant';

    const notifAdmin = {
      avatarIcon: 'Users',
      color: '',
      avatarContent: '',
      img: '',
      type: 'feedBack',
      link: '/apps/feedback',
      title: `${userName} a soumis un feedback`,
      subtitle: 'Nouveau feedback à consulter',
    };
    const adminList = await this.userService.findadminUser();
    const arrayOfPromiseToNafication = [];
    adminList.forEach((el: any) => {
      arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
    });
    await Promise.all(arrayOfPromiseToNafication);

    return newFeed.save();
  }

  async DeletefeedBack(id: string): Promise<any> {
    const feedBack = await this.feedBackModule.deleteOne({ _id: id });
    return feedBack;
  }

  async ResponsefeedBack(id: string, response: string): Promise<any> {
    const feedBack = await this.feedBackModule.updateOne(
      { _id: id },
      {
        response,
      },
    );

    const feedBackById = await this.feedBackModule.findById(id);
    const userId = feedBackById.userId;
    const notifUser = {
      avatarIcon: 'Users',
      color: '',
      avatarContent: '',
      img: '',
      type: 'feedBack',
      link: 'apps/myfeedback',
      title: 'New feedback Responce',
      subtitle: 'New feedback Responce',
    };

    const notif = await this.notificationService.addNotif(userId, notifUser);

    return feedBack;
  }

  async findfeedBack(user: string): Promise<any | undefined> {
    const feedBack = await this.feedBackModule.find({ userId: user }).populate({
      path: 'userId',
      select: 'profileData',
    });
    if (!feedBack) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return feedBack;
    }
  }

  async findfeedBacks(): Promise<any | undefined> {
    const feedBack = await this.feedBackModule.find().populate({
      path: 'userId',
      select: 'profileData',
    });
    if (!feedBack) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return feedBack;
    }
  }
}
