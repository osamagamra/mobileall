import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { Qualifications, QualificationsDocument } from './qualification.schema';
import * as moment from 'moment';
import { NotificationService } from '../notification/notification.service';
import { isEmpty } from 'lodash';

@Injectable()
export class QualificationsService {
  constructor(
    @InjectModel('Qualifications')
    private readonly qualificationModule: Model<QualificationsDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  async addqualification(qualification: any): Promise<any> {
    try {
      const newRole = await this.qualificationModule.create({
        ...qualification,
      });
      newRole.save();

      const notif = {
        avatarIcon: 'MessageSquare',
        color: '',
        avatarContent: '',
        type: 'qualification',
        img: '',
        title: 'New qualification',
        link: '',
        subtitle: 'New qualification ',
      };

      await this.notificationService.addNotif(qualification?.qualificatorId, notif);
      return newRole;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updatequalification(id: string, qualifi: any): Promise<any> {
    try {
      const Qualifications = await this.qualificationModule.findById(id);

      if (Qualifications) {
        await this.qualificationModule.findByIdAndUpdate(Qualifications._id, {
          dateQualif: moment().format('MMMM Do, YYYY, hh:mm a'),
          userId: qualifi.userId,
          applicationId: qualifi.applicationId,
          qualificatorId: qualifi.qualificatorId,
          cooptationId: qualifi.cooptationId,
          qualificationResult: qualifi.qualificationResult,
          status: qualifi.status,
          note: qualifi.note,
          rate: qualifi.rate ?? 0,
        });

        return Qualifications;
      } else {
        throw new HttpException(
          'Qualifications Not exist',
          HttpStatus.NOT_FOUND,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async deletequalification(id: string): Promise<any> {
    const Qualifications = await this.qualificationModule.findOneAndDelete({
      _id: id,
    });
    if (!Qualifications) {
      throw new HttpException('Qualifications Not Found', HttpStatus.NOT_FOUND);
    } else {
      return Qualifications;
    }
  }

  async findqualification(qualifi: any): Promise<Qualifications[] | undefined> {
    const Qualifications = await this.qualificationModule.find().populate([
      {
        path: 'userId',
        model: 'User',
      },
      {
        path: 'qualificatorId',
        model: 'User',
      },
      {
        path: 'cvId',
        model: 'Cvtech',
      },
      {
        path: 'cooptationId',
        populate: [
          {
            path: 'offer',
            model: 'Offer',
          },
        ],
      },
    ]);
    if (!Qualifications) {
      throw new HttpException(
        'No Qualifications is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      let qualificationsFiltred = Qualifications;

      if (!isEmpty(qualifi?.qualificator)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          el.qualificatorId?.profileData?.header?.username
            ?.toLowerCase()
            .includes(qualifi?.qualificator?.toLowerCase()),
        );
      }
      if (!isEmpty(qualifi?.username)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          el.userId?.profileData?.header?.username
            ?.toLowerCase()
            .includes(qualifi?.username?.toLowerCase()),
        );
      }
      if (!isEmpty(qualifi?.status)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          qualifi?.status.includes(el?.status),
        );
      }

      return qualificationsFiltred;
    }
  }
  async findqualificationByID(
    id: string,
    qualifi: any,
  ): Promise<Qualifications[] | undefined> {
    const Qualifications = await this.qualificationModule
      .find({
        qualificatorId: id,
      })
      .populate([
        {
          path: 'userId',
        },
        {
          path: 'qualificatorId',
        },
        {
          path: 'cvId',
          model: 'Cvtech',
        },
        {
          path: 'cooptationId',
          populate: [
            {
              path: 'offer',
              model: 'Offer',
            },
          ],
        },
      ]);
    if (!Qualifications) {
      throw new HttpException(
        'No Qualifications is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      let qualificationsFiltred = Qualifications;

      if (!isEmpty(qualifi?.qualificator)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          el.qualificatorId?.profileData?.header?.username
            ?.toLowerCase()
            .includes(qualifi?.qualificator?.toLowerCase()),
        );
      }
      if (!isEmpty(qualifi?.username)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          el.userId?.profileData?.header?.username
            ?.toLowerCase()
            .includes(qualifi?.username?.toLowerCase()),
        );
      }
      if (!isEmpty(qualifi?.status)) {
        qualificationsFiltred = qualificationsFiltred.filter((el: any) =>
          qualifi?.status.includes(el?.status),
        );
      }

      return qualificationsFiltred;
    }
  }
}
