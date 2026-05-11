import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { documentsR, documentsRDocument } from './documentsR.schema';
import { CreatedocumentsRDTO } from './dtos/documentsR-dtos';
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
export class DocumentsRService {
  constructor(
    @InjectModel('documentsR')
    private readonly documentsRModule: Model<documentsRDocument>,
    private userService: UserService,
    private readonly notificationService: NotificationService,
  ) {}

  private getUserDisplayName(user: any): string {
  return (
    user?.profileData?.header?.username ||
    user?.profileData?.header?.fullName ||
    user?.name ||
    'Utilisateur'
  );
}


  async adddocumentsR(
    createdocumentsRDTO: CreatedocumentsRDTO,
    user: string,
  ): Promise<any> {
    const currentUser: any = await this.userService.getUserById(user);
const userName = this.getUserDisplayName(currentUser);

    const newFeed = await this.documentsRModule.create({
      request: createdocumentsRDTO.request,
      requestType: createdocumentsRDTO.requestType,
      userId: user,
    });
    const notifAdmin = {
  avatarIcon: 'Users',
  color: '',
  avatarContent: '',
  img: '',
  type: 'documentsR',
  link: `/apps/documentsR?consultant=${encodeURIComponent(userName)}`,
  title: `${userName} demande un document`,
  subtitle: `'En attente de traitement'`,
};

    const adminList = await this.userService.findadminUser();
    const arrayOfPromiseToNafication = [];
    adminList.forEach((el: any) => {
      arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
    });
    await Promise.all(arrayOfPromiseToNafication);

    return newFeed.save();
  }

  async DeletedocumentsR(id: string): Promise<any> {
    const documentsR = await this.documentsRModule.deleteOne({ _id: id });
    return documentsR;
  }

  async ResponsedocumentsR(
    id: string,
    response: string,
    file: string,
  ): Promise<any> {
    const documentsR = await this.documentsRModule
      .findOneAndUpdate(
        { _id: id },
        {
          response,
          file,
        },
        { new: true },
      )
      .lean();

    const userId = documentsR.userId;
    const notifUser = {
      avatarIcon: 'Users',
      color: '',
      avatarContent: '',
      img: '',
      type: 'documentsR',
      link: 'apps/mydocumentsR',
      title: 'New documents Response !',
      subtitle: 'New documents Response !',
    };

    const notif = await this.notificationService.addNotif(userId, notifUser);

    return documentsR;
  }

  async UpdateIsOpeneddocumentsR(id: string): Promise<any> {
    const documentsR = await this.documentsRModule.updateOne(
      { _id: id },
      { isOpened: true },
    );

    return documentsR;
  }

  async finddocumentsR(user: string): Promise<any | undefined> {
    const documentsR = await this.documentsRModule
      .find({ userId: user })
      .populate({
        path: 'userId',
        select: ['profileData', 'dateOfStart', 'dateOfbirth'],
      });
    if (!documentsR) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return documentsR;
    }
  }

  async finddocumentsRs(): Promise<any | undefined> {
    const documentsR = await this.documentsRModule.find().populate({
      path: 'userId',
      select: ['profileData', 'dateOfStart', 'dateOfbirth'],
    });
    if (!documentsR) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return documentsR;
    }
  }
}
