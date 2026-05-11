import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import {
  Application,
  ApplicationDocument,
} from 'src/application/application.schema';

import * as moment from 'moment';
import { ApplicationDto } from 'src/application/applicationDto';
import { UserService } from 'src/user/user.service';
import { NotificationService } from 'src/notification/notification.service';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { OfferDocument } from 'src/offer/offer.schema';

import _, { groupBy } from 'lodash';
import { shouldRunChangeStreamWatchers } from '../common/runtime/run-modes';

import { isEmpty, isNil } from 'lodash';

@Injectable()
export class ApplicationService {
  constructor(
    @InjectModel('application')
    private readonly ApplicationModule: Model<ApplicationDocument>,
    private readonly userService: UserService,
    private readonly notificationService: NotificationService,
    private readonly SocketGateway: SocketGateway,
    @InjectModel('Offer')
    private readonly OfferModule: Model<OfferDocument>,
  ) {}

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.ApplicationModule.watch<ApplicationDocument>([], {
      fullDocument: 'updateLookup', // get full document after action
    }).on('change', (e: any) => {
      if (['insert', 'update'].includes(e.operationType)) {
        this.SocketGateway.sendFromServerToClient('application', 'refetech');
      }
    });
  }

  async addApplication(ApplicationDto: ApplicationDto): Promise<any> {
    try {
      const newApplication = await this.ApplicationModule.create({
        ...ApplicationDto,
      });
      newApplication.save();

      await newApplication.populate({ path: 'user', select: 'profileData name' });
      const populatedUser = newApplication.user as any;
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
        type: 'Application',
        link: '/pages/application',
        title: `${userName} a postulé à une offre`,
        subtitle: 'Nouvelle candidature à traiter',
      };
      const adminList = await this.userService.findadminUser();

      const arrayOfPromiseToNafication = [];
      adminList.forEach((el: any) => {
        arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
      });
      await Promise.all(arrayOfPromiseToNafication);

      const offer = await this.OfferModule.findById(ApplicationDto.offer);
      await this.OfferModule.findByIdAndUpdate(ApplicationDto.offer, {
        applynbr: offer.applynbr + 1,
      });

      return newApplication;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
  async findappByFilter(filter: any): Promise<any | undefined> {
    let filtredapp = [];
    const app = await this.ApplicationModule.find({}).populate([
      {
        path: 'user',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
        ],
      },
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
          {
            path: 'company',
            model: 'Company',
          },
        ],
      },
    ]);

    if (!app) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      filtredapp = app;
      if (!isEmpty(filter?.status)) {
        filtredapp = filtredapp.filter((el: any) =>
          filter?.status?.includes(el?.status),
        );
      }
      if (!isEmpty(filter?.month)) {
        filtredapp = filtredapp.filter(
          (el: any) =>
            moment(filter.month, 'MMMM Do, YYYY, hh:mm a').format('YYYY-MM') ===
            moment(el.date, 'MMMM Do, YYYY, hh:mm a').format('YYYY-MM'),
        );
      }
      if (!isEmpty(filter?.currentTask)) {
        filtredapp = filtredapp.filter((el: any) =>
          filter?.currentTask.includes(el?.currentTask),
        );
      }
      if (!isEmpty(filter?.username)) {
        filtredapp = filtredapp.filter(
          (el: any) => el?.user.profileData.header.username === el?.username,
        );
      }

      const page = filter?.page ?? 1;
      const perPage = filter?.perPage ?? 0;
      if (perPage > 0) {
        const total = filtredapp.length;
        const start = (page - 1) * perPage;
        return { data: filtredapp.slice(start, start + perPage), total, page, perPage };
      }
      return { data: filtredapp, total: filtredapp.length, page: 1, perPage: 0 };
    }
  }
  async addApplicationList(ApplicationDto: any[]): Promise<any> {
    try {
      const arrayOfPromiseApp = [];
      ApplicationDto.forEach((app: any) => {
        arrayOfPromiseApp.push(
          this.ApplicationModule.create({
            ...app,
          }),
        );
      });
      await Promise.all(arrayOfPromiseApp);

      const notifAdmin = {
        avatarIcon: 'Users',
        color: '',
        avatarContent: '',
        img: '',
        type: 'Application',
        link: '/pages/application',
        title: 'New Application Created',
        subtitle: 'New Application',
      };
      const adminList = await this.userService.findadminUser();

      const arrayOfPromiseToNafication = [];
      adminList.forEach((el: any) => {
        arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
      });
      await Promise.all(arrayOfPromiseToNafication);
      return ApplicationDto;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async UpdateApplicationStatus(
    id: string,
    status: string,
    userId: string,
  ): Promise<any> {
    try {
      const newApplication = await this.ApplicationModule.findByIdAndUpdate(
        id,
        {
          status: status,
        },
      );

      if (status === 'done') {
        const listOfApplicationByUserId = await this.ApplicationModule.find({
          user: userId,
          status: 'init',
        });

        if (listOfApplicationByUserId) {
          listOfApplicationByUserId.forEach(async (el) => {
            await this.ApplicationModule.findByIdAndUpdate(el._id, {
              status: 'rejected',
            });
          });
        }
      }

      return newApplication;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async UpdateApplicationCompanyStatus(
    id: string,
    status: string,
    userId: string,
    rejectionReason: any,
  ): Promise<any> {
    try {
      if (status === 'accepted') {
        const newApplication = await this.ApplicationModule.findByIdAndUpdate(
          id,
          {
            status: status,
          },
        );

        const listOfApplicationByUserId = await this.ApplicationModule.find({
          user: userId,
          status: 'init',
        });

        if (listOfApplicationByUserId) {
          listOfApplicationByUserId.forEach(async (el) => {
            await this.ApplicationModule.findByIdAndUpdate(el._id, {
              status: 'rejected',
              rejectionReason: ' User has been accepted ',
            });
          });
        }

        return newApplication;
      } else {
        const newApplication = await this.ApplicationModule.findByIdAndUpdate(
          id,
          {
            status: status,
            rejectionReason: rejectionReason?.rejectionReason,
          },
        );
        return newApplication;
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findApplicationByUserId(
    id: string,
  ): Promise<Application[] | undefined> {
    //
    const Applications = await this.ApplicationModule.find({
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
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
          {
            path: 'company',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Applications) {
      throw new HttpException(
        'No Applications Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Applications;
    }
  }

  async findApplicationByCompany(
    id: string,
  ): Promise<Application[] | undefined> {
    //
    const Applications = await this.ApplicationModule.find({
      company: id,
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
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
          {
            path: 'company',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Applications) {
      throw new HttpException(
        'No Applications Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Applications;
    }
  }
  async findApplicationByOffer(id: string): Promise<any | undefined> {
    //
    const applications: any[] = await this.ApplicationModule.find({
      offer: id,
    }).populate([
      {
        path: 'user',
      },
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
          {
            path: 'company',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!applications) {
      throw new HttpException(
        'No Applications Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const grouped_data = groupBy(
        applications.map((el: any) => ({
          ...el,
          date: moment(el.date, 'MMMM Do, YYYY, hh:mm a').format('YYYY-MM-DD'),
        })),
        'date',
      );

      const arrayKPI = [];

      Object.keys(grouped_data).forEach((el) => {
        arrayKPI.push({
          day: el,
          nbapply: grouped_data[el]?.length,
        });
      });

      return { list: applications, arrayKPI };
    }
  }

  async findApplication(): Promise<Application[] | undefined> {
    const Applications = await this.ApplicationModule.find().populate([
      {
        path: 'user',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
        ],
      },
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
          {
            path: 'company',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Applications) {
      throw new HttpException(
        'No Applications Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Applications;
    }
  }
}
