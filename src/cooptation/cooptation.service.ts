import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { Cooptation, CooptationDocument } from './cooptation.schema';

import * as moment from 'moment';
import { CooptationDto } from './CooptationDto';
import { UserService } from 'src/user/user.service';
import { NotificationService } from 'src/notification/notification.service';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { CooptEngineDocument } from 'src/coopt-engine/coopt-engine.schema';
import { CooptTreeDocument } from 'src/coopt-tree-user/coopt-tree.schema';
import _, { isEmpty, isNil, sortBy } from 'lodash';
import { QualificationsService } from 'src/qualification/qualification.service';
import { shouldRunChangeStreamWatchers } from '../common/runtime/run-modes';

@Injectable()
export class CooptationService {
  constructor(
    @InjectModel('cooptation')
    private readonly CooptationModule: Model<CooptationDocument>,
    private readonly userService: UserService,
    private readonly qualificationsService: QualificationsService,
    @InjectModel('CooptEngine')
    private readonly CooptEngine: Model<CooptEngineDocument>,
    @InjectModel('CooptTree')
    private readonly CooptTree: Model<CooptTreeDocument>,
    private readonly notificationService: NotificationService,
    private readonly SocketGateway: SocketGateway,
  ) {}

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.CooptationModule.watch<CooptationDocument>([], {
      fullDocument: 'updateLookup', // get full document after action
    }).on('change', (e: any) => {
      if (['insert', 'update'].includes(e.operationType)) {
        this.SocketGateway.sendFromServerToClient('cooptation', 'refetech');
      }
    });
  }

  async addCooptation(Cooptation: CooptationDto): Promise<any> {
    try {
      const score = await this.userService.calculateScoreCoopt(
        Cooptation.member,
      );
      if (Cooptation.cvs && Cooptation.cvs.length > 0) {
        Cooptation.cvs.map(async (cv) => {
          const newRole = await this.CooptationModule.create({
            ...Cooptation,
            cv: cv,
            description: Cooptation.description,
            trustrate: Cooptation.trustrate,
            primeProfile: Cooptation.primeProfile || 'default',
            primeOffer: Cooptation.primeOffer || 'default',
            currentMemberScore: score.score,
            candidatEmail: Cooptation.candidatEmail,
            submitedSkills: Cooptation.submitedSkills,
          });
          newRole.save();
        });

        const notifMember = {
          avatarIcon: 'Users',
          color: '',
          avatarContent: '',
          img: '',
          type: 'Cooptation',
          link: '',
          title: 'New Cooptation Send',
          subtitle: 'New Cooptation For ' + Cooptation.candidatEmail,
        };
        const cation = await this.notificationService.addNotif(Cooptation.member, notifMember);

        const notifAdmin = {
          avatarIcon: 'Users',
          color: '',
          avatarContent: '',
          img: '',
          type: 'Cooptation',
          link: '',
          title: 'New Cooptation Created (status send)',
          subtitle: 'New Cooptation For ' + Cooptation.candidatEmail,
        };
        const adminList = await this.userService.findadminUser();

        const arrayOfPromiseToNafication = [];
        adminList.forEach((el: any) => {
          arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
        });
        await Promise.all(arrayOfPromiseToNafication);

        return Cooptation;
      } else {
        const newRole = await this.CooptationModule.create({
          ...Cooptation,
          status: Cooptation.status || 'send',
          trustrate: Cooptation.trustrate,
          primeProfile: Cooptation.primeProfile || 'default',
          primeOffer: Cooptation.primeOffer || 'default',
          currentMemberScore: score.score,
          candidatEmail: Cooptation.candidatEmail || '',
        });
        newRole.save();
        const notifMember = {
          avatarIcon: 'Users',
          color: '',
          avatarContent: '',
          img: '',
          type: 'Cooptation',
          link: '',
          title: 'New Cooptation Send',
          subtitle: 'New Cooptation For ' + Cooptation.candidatEmail,
        };
        const cation = await this.notificationService.addNotif(Cooptation.member, notifMember);

        const notifAdmin = {
          avatarIcon: 'Users',
          color: '',
          avatarContent: '',
          img: '',
          type: 'Cooptation',
          link: '',
          title: 'New Cooptation Created',
          subtitle: 'New Cooptation For ' + Cooptation.candidatEmail,
        };
        const adminList = await this.userService.findadminUser();

        // const arrayOfPromiseToNafication = [];
        // adminList.forEach((el: any) => {
        //   arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifAdmin));
        // });
        //await Promise.all(arrayOfPromiseToNafication);
        return newRole;
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateCooptation(id: string, Cooptation: CooptationDto): Promise<any> {
    try {
      const Cooptations = await this.CooptationModule.findById(id);

      if (Cooptations) {
        await this.CooptationModule.findByIdAndUpdate(Cooptations._id, {
          //          cvtech: Cooptation.cvtech || Cooptations.cvtech,
          trustrate: Cooptation.trustrate || Cooptations.trustrate,
          currentMemberScore: Cooptation.currentMemberScore,
        });

        return Cooptations;
      } else {
        throw new HttpException('Cooptations Not exist', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
  async updateCooptationapport(id: string, apportAmount: string): Promise<any> {
    try {
      const Cooptations = await this.CooptationModule.findById(id);

      if (Cooptations) {
        await this.CooptationModule.findByIdAndUpdate(Cooptations._id, {
          apportAmount,
        });

        return Cooptations;
      } else {
        throw new HttpException('Cooptations Not exist', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateCooptationPrime(id: string, prime: string): Promise<any> {
    const Cooptations = await this.CooptationModule.findById(id);

    if (Cooptations) {
      await this.CooptationModule.findByIdAndUpdate(Cooptations._id, {
        //        primeProfile: prime,
      });

      return Cooptations;
    } else {
      throw new HttpException('Cooptations Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateCooptationstatus(id: string, status: string): Promise<any> {
    const Cooptations = await this.CooptationModule.findById(id);

    if (Cooptations) {
      await this.CooptationModule.findByIdAndUpdate(Cooptations._id, {
        //        status: status,
      });

      return Cooptations;
    } else {
      throw new HttpException('Cooptations Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateCooptationsend(): Promise<any> {
    const Cooptations = await this.CooptationModule.updateMany(
      { status: 'send' },
      {
        status: 'deleted',
      },
    );

    return Cooptations;
  }

  async updateCooptationTask(id: string, task: string): Promise<any> {
    const Cooptations = await this.CooptationModule.findById(id);

    if (Cooptations) {
      await this.CooptationModule.findByIdAndUpdate(Cooptations._id, {
        //        currentTask: task,
      });

      return Cooptations;
    } else {
      throw new HttpException('Cooptations Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateCooptationStatusForCandidat(
    userId: string,
    status: string,
  ): Promise<any> {
    const Cooptations = await this.CooptationModule.updateOne(
      { candidat: userId },
      { $set: { status: status } },
    );

    if (Cooptations) {
      return Cooptations;
    } else {
      throw new HttpException('mongoose error', HttpStatus.NOT_MODIFIED);
    }
  }
  async deleteCooptation(id: string, memberId: string): Promise<any> {
    const Cooptations = await this.CooptationModule.findOneAndDelete({
      _id: id,
    });
    if (!Cooptations) {
      throw new HttpException('Cooptations Not Found', HttpStatus.NOT_FOUND);
    } else {
      if (mongoose.isValidObjectId(memberId)) {
        this.userService.deleteuser(memberId);
      }
      return Cooptations;
    }
  }

  async findCooptation(): Promise<Cooptation[] | undefined> {
    const Cooptations = await this.CooptationModule.find().populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      ,
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations) {
      throw new HttpException('No Cooptations is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cooptations;
    }
  }

  async findCooptationByFilter(filter: any): Promise<Cooptation[] | undefined> {
    const Cooptations = await this.CooptationModule.find({
      status: {
        $regex: `${filter?.currentStatus?.value ?? ''}.*`,
        $options: 'i',
      },
      type: {
        $regex: `${filter?.searchtype ?? ''}.*`,
        $options: 'i',
      },
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      ,
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations) {
      throw new HttpException('No Cooptations is Found ', HttpStatus.NOT_FOUND);
    } else {
      let cooptationsFiltred = Cooptations;

      if (!isEmpty(filter?.searchCandidat)) {
        cooptationsFiltred = cooptationsFiltred.filter((item: any) =>
          item?.candidat?.profileData.header.username
            ?.toLowerCase()
            .includes(filter?.searchCandidat?.toLowerCase()),
        );
      }

      if (!isEmpty(filter?.searchMember)) {
        cooptationsFiltred = cooptationsFiltred.filter((item: any) =>
          item?.member?.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.searchMember?.toLowerCase()),
        );
      }

      if (!isEmpty(filter?.searchOffer)) {
        cooptationsFiltred = cooptationsFiltred.filter((item: any) =>
          item.offer?.title
            ?.toLowerCase()
            .includes(filter?.searchOffer?.toLowerCase()),
        );
      }

      if (!isEmpty(filter?.searchauthor)) {
        cooptationsFiltred = cooptationsFiltred.filter((item: any) =>
          item.offer?.create_by?.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.searchauthor?.toLowerCase()),
        );
      }

      const sortedArray = sortBy(cooptationsFiltred, function (o) {
        return moment(o?.date, 'MMMM Do, YYYY, hh:mm a');
      }).reverse();

      const page = filter?.page ?? 1;
      const perPage = filter?.perPage ?? 0;
      if (perPage > 0) {
        const total = sortedArray.length;
        const start = (page - 1) * perPage;
        return { data: sortedArray.slice(start, start + perPage), total, page, perPage } as any;
      }
      return { data: sortedArray, total: sortedArray.length, page: 1, perPage: 0 } as any;
    }
  }

  async findCooptationByUserId(id: string): Promise<Cooptation[] | undefined> {
    const Cooptations = await this.CooptationModule.find().populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
    ]);
    if (!Cooptations) {
      throw new HttpException('No Cooptations is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cooptations;
    }
  }
  async findMyCooptationKPI(id: string): Promise<Cooptation[] | undefined> {
    const Cooptations = await this.CooptationModule.find({
      member: id,
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
    ]);
    if (!Cooptations) {
      throw new HttpException('No Cooptations is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cooptations;
    }
  }

  async findCooptationById(id: string): Promise<Cooptation | undefined> {
    const Cooptations = await this.CooptationModule.findOne({
      _id: id,
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
    ]);
    if (!Cooptations) {
      throw new HttpException('No Cooptations is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cooptations;
    }
  }

  async updateCooptationQualificator(
    cooptationId: string,
    qualificator: string,
    userId: string,
  ): Promise<any> {
    //UpdateStatus cooptation
    const cooptation = await this.CooptationModule.findByIdAndUpdate(
      cooptationId,
      {
        qualificatorId: qualificator,
      },
    );

    // add on qualificator:
    const qualifications = await this.qualificationsService.addqualification({
      userId: userId,
      applicationId: null,
      qualificatorId: qualificator,
      cooptationId: cooptationId,
      qualificationResult: [],
    });

    return { cooptation, qualifications };
  }
  async findCooptationByCooptedId(
    id: string,
    memberId?: string,
  ): Promise<Cooptation | undefined> {
    const Cooptations: any = await this.CooptationModule.find({
      candidat: id,
      $or: [
        { status: 'accepted' },
        { status: 'inprogress' },
        { status: 'desactivated' },
      ],
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
          '_id',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations) {
      throw new HttpException(
        'No Cooptations Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      if (memberId) {
        return (
          Cooptations.find((coop) => coop.member._id.equals(memberId)) ??
          Cooptations[0]
        );
      } else return Cooptations[0];
    }
  }
  async findCooptationByCooptedIdByStatus(
    id: string,
    status: 'accepted' | 'inprogress' | 'desactivated' | 'rejected' | 'send',
  ): Promise<any | undefined> {
    const Cooptations = await this.CooptationModule.findOne({
      candidat: id,
      status: status,
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations) {
      throw new HttpException(
        'No Cooptations Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Cooptations;
    }
  }
  async findCooptationApplicationByCooptedId(
    id: string,
    status: string,
  ): Promise<Cooptation | undefined> {
    const Cooptations = await this.CooptationModule.find({
      candidat: id,
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations) {
      throw new HttpException(
        'No Cooptations Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Cooptations[0];
    }
  }
  async findCooptationApplicationByCooptedIdAndType(
    id: string,
    status: string,
    type: string,
  ): Promise<Cooptation | undefined> {
    let Cooptations = await this.CooptationModule.find({
      candidat: id,
      type,
    }).populate([
      {
        path: 'member',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'qualificatorId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'useTJM',
        ],
      },
      {
        path: 'candidat',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.role',
          'profileData.TJM',
          'useTJM',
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
        ],
      },
      {
        path: 'cvtech',
      },
    ]);
    if (!Cooptations || isEmpty(Cooptations) || isNil(Cooptations)) {
      Cooptations = await this.CooptationModule.find({
        candidat: id,
      }).populate([
        {
          path: 'member',
          select: [
            'profileData.header',
            'profileData.userAbout',
            'profileData.role',
            'profileData.TJM',
            'useTJM',
          ],
        },
        {
          path: 'qualificatorId',
          select: [
            'profileData.header',
            'profileData.userAbout',
            'profileData.TJM',
            'useTJM',
          ],
        },
        {
          path: 'candidat',
          select: [
            'profileData.header',
            'profileData.userAbout',
            'profileData.role',
            'profileData.TJM',
            'useTJM',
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
          ],
        },
        {
          path: 'cvtech',
        },
      ]);
    }
    if (!Cooptations) {
      throw new HttpException(
        'No Cooptations Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Cooptations[0];
    }
  }

  async ApplyProcess(
    coopId: string,
    offerId: string | null,
    offerPrime: string | null,
    userId: string,
    memberId: string,
    TJM: string,
  ): Promise<Cooptation | undefined> {
    const user = this.userService.updateUserTJM(userId, TJM);

    if (user) {
      const Cooptations = await this.CooptationModule.findByIdAndUpdate(
        coopId,
        {
          offer: offerId,
          member: memberId,
          type: 'profile',
          status: 'accepted',
          primeOffer: offerPrime,
        },
      );
      if (!Cooptations) {
        throw new HttpException(
          'No Cooptations Done is Found for this User ',
          HttpStatus.NOT_FOUND,
        );
      } else {
        const Cooptation = await this.CooptationModule.findById(
          coopId,
        ).populate('offer');

        //const parentID = Cooptation.offer.create_by;

        const coopEngine = await this.CooptEngine.findOneAndUpdate(
          {
            // parentId: parentID,
            userId: userId,
          },
          { offerId: offerId },
        );
        const coopTree = await this.CooptTree.findOneAndUpdate(
          {
            //parentId: parentID,
            userId: userId,
          },
          { offerId: offerId },
        );
        return Cooptations;
      }
    } else {
      throw new HttpException('No User Found', HttpStatus.NOT_FOUND);
    }
  }
  async updateCooptationNewMember(
    coopId: string,
    memberId: string,
    offerId: string,
  ): Promise<Cooptation | undefined> {
    if (isNil(offerId) || isEmpty(offerId) || offerId === 'undefined') {
      const Cooptations = await this.CooptationModule.findByIdAndUpdate(
        coopId,
        {
          $set: { member: memberId },
          $unset: { offer: offerId },
        },
      );

      if (!Cooptations) {
        throw new HttpException(
          'No Cooptations Done is Found for this User ',
          HttpStatus.NOT_FOUND,
        );
      }
      return Cooptations;
    } else {
      const Cooptations = await this.CooptationModule.findByIdAndUpdate(
        coopId,
        {
          member: memberId,
          offer: offerId,
        },
      );

      if (!Cooptations) {
        throw new HttpException(
          'No Cooptations Done is Found for this User ',
          HttpStatus.NOT_FOUND,
        );
      }

      return Cooptations;
    }
  }
  async createOrUpdateCooptationNewMemberByType(
    coopId: string,
    memberId: string,
    offerId: string,
    type: string,
  ): Promise<Cooptation | undefined> {
    const oldCooptation = await this.CooptationModule.findById(coopId);

    // update if it's the same type of cooptation exist
    if (oldCooptation.type === type) {
      if (isNil(offerId) || isEmpty(offerId) || offerId === 'undefined') {
        const Cooptations = await this.CooptationModule.findByIdAndUpdate(
          coopId,
          {
            $set: { member: memberId, type },
            $unset: { offer: offerId },
          },
        );

        if (!Cooptations) {
          throw new HttpException(
            'No Cooptations Done is Found for this User ',
            HttpStatus.NOT_FOUND,
          );
        }
        return Cooptations;
      } else {
        const Cooptations = await this.CooptationModule.findByIdAndUpdate(
          coopId,
          {
            member: memberId,
            type,
            offer: offerId,
          },
        );

        if (!Cooptations) {
          throw new HttpException(
            'No Cooptations Done is Found for this User ',
            HttpStatus.NOT_FOUND,
          );
        }

        return Cooptations;
      }
    } else {
      const newCoopt = await this.CooptationModule.create({
        member: memberId,
        candidat: oldCooptation.candidat,
        trustrate: 0,
        type: type,
        primeProfile: 'default',
        primeOffer: 'default',
        offer: offerId !== 'undefined' ? offerId ?? null : null,
        cvs: null,
        description: '',
        candidatEmail: '',
        submitedSkills: [],
        status: 'accepted',
        currentMemberScore: '',
      });
      newCoopt.save();
      return newCoopt;
    }
  }
}
