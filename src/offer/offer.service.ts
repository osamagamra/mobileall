import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Offer, OfferDocument } from './offer.schema';
import { CreateOfferDTO } from './dtos/offer-dto';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as moment from 'moment';
import { notificationDocument } from '../notification/notification.schema';
import { notif } from 'src/notification/dtos/notificationDTO';
import { CompanyService } from './../company/company.service';
import { isEmpty, forEach } from 'lodash';

@Injectable()
export class OfferService {
  constructor(
    @InjectModel('Offer')
    private readonly OfferModel: Model<OfferDocument>,
    @InjectModel('Notification')
    private readonly NotificationModule: Model<notificationDocument>,
    private companyService: CompanyService,
  ) {}

  //
  async addNotifMulti(notifDTO: notif): Promise<any | undefined> {
    const notif = await this.NotificationModule.updateMany(
      {},
      {
        $push: {
          list: {
            ...notifDTO,
            date: moment().format('MMMM Do, YYYY, h:mma'),
            id: Math.floor(Math.random() * 100000) + 1,
          },
        },
      },
      { new: true },
    );

    return notif;
  }

  async addOffer(createOfferDTO: CreateOfferDTO): Promise<any> {
    try {
      const Company = await this.companyService.findCompanyById(
        createOfferDTO.company,
      );
      const newUser = await this.OfferModel.create({
        ...createOfferDTO,
        typeOffer: Company.OfferType,
      });
      newUser.save();

      const notif = {
        avatarIcon: 'Radio',
        color: 'light-info',
        avatarContent: '',
        img: '',
        type: 'Offer',
        title: 'New Offer',
        subtitle: 'New Offer ' + createOfferDTO.title,
        isOpened: false,
        link: '/pages/userOffer/detail/' + newUser._id,
        date: moment().format('MMMM Do, YYYY, hh:mm a'),
        id: '0',
      };
      this.addNotifMulti(notif);
      return newUser;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateOffer(id: string, CreateOfferDTO: CreateOfferDTO): Promise<any> {
    const Offer: any = await this.OfferModel.findById(id);

    if (Offer) {
      try {
        const Company = await this.companyService.findCompanyById(
          Offer.company,
        );

        const newOffer = await this.OfferModel.findByIdAndUpdate(Offer._id, {
          title: CreateOfferDTO.title || Offer.title,
          description: CreateOfferDTO.description || Offer.description,
          company: CreateOfferDTO.company || Offer.company,
          requiredSkills: CreateOfferDTO.requiredSkills || Offer.requiredSkills,
          duration: CreateOfferDTO.duration || Offer.duration,
          shortDescription:
            CreateOfferDTO.shortDescription || Offer.shortDescription,
          startDate: CreateOfferDTO.startDate || Offer.startDate,
          expYears: CreateOfferDTO.expYears || Offer.expYears,
          type: CreateOfferDTO.type || Offer.type,
          image: CreateOfferDTO.image || Offer.image,
          contract: CreateOfferDTO.contract || Offer.contract,
          address: CreateOfferDTO.address || Offer.address,
          status: CreateOfferDTO.status || Offer.status,
          category: CreateOfferDTO.category || Offer.category,
          date: moment().format('MMMM Do, YYYY, hh:mm a') || Offer.date,
          primeProfile: CreateOfferDTO.primeProfile || Offer.primeProfile,
          primeOffer: CreateOfferDTO.primeOffer || Offer.primeOffer,
          oneShot: CreateOfferDTO.oneShot || Offer.oneShot,
          TJM: CreateOfferDTO.TJM || Offer.TJM,
          maxAccUser: CreateOfferDTO.maxAccUser || Offer.maxAccUser,
          possibleShare: CreateOfferDTO.possibleShare || Offer.possibleShare,
          shareContact:
            CreateOfferDTO.shareContact || Offer?.shareContact || true,
          shareMail: CreateOfferDTO.shareMail || Offer?.shareMail || true,
          shareName: CreateOfferDTO.shareName || Offer?.shareName || true,
          typeOffer: Company.OfferType,

          secteurs: CreateOfferDTO.secteurs,
          postes: CreateOfferDTO.postes,
        });

        return newOffer;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('offer Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateOfferListUser(id: string, userId: string): Promise<any> {
    const Offer = await this.OfferModel.findById(id);

    if (Offer) {
      try {
        const list = Offer?.userList;
        list.push(userId);
        const newOffer = await this.OfferModel.findByIdAndUpdate(Offer._id, {
          userList: list,
        });

        return newOffer;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('offer Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateOfferStatus(id: string, status: string): Promise<any> {
    const Offer = await this.OfferModel.findById(id);

    if (Offer) {
      const newOffer = await this.OfferModel.findByIdAndUpdate(Offer._id, {
        status: status || Offer.status,
        date: moment().format('MMMM Do, YYYY, hh:mm a') || Offer.date,
      });

      return newOffer;
    } else {
      throw new HttpException('offer Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async deleteOffer(id: string): Promise<Offer | undefined> {
    const Offer = await this.OfferModel.findOneAndDelete({ _id: id });
    if (!Offer) {
      throw new HttpException('Offer Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async findOffers(): Promise<any | undefined> {
    const Offer = await this.OfferModel.find()
      .populate([
        {
          path: 'company',
        },
        {
          path: 'create_by',
          model: 'User',
          select: ['profileData.header', 'profileData.role'],
        },
      ])

      .sort({ date: -1 });
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async findOffersByCriteria(filter: any): Promise<any | undefined> {
    const Offer = await this.OfferModel.find({
      title: {
        $regex: `.*${filter?.title ?? ''}.*`,
        $options: 'i',
      },
      status: {
        $regex: `.*${filter?.status ?? ''}.*`,
        $options: 'i',
      },
    })
      .populate([
        {
          path: 'company',
        },
        {
          path: 'create_by',
          model: 'User',
          select: ['profileData.header', 'profileData.role'],
        },
      ])

      .sort({ date: -1 });
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async findOffersUserByCriteria(filter: any): Promise<any | undefined> {
    const Offer = await this.OfferModel.find({
      type: {
        $regex: `.*${filter?.type ?? ''}.*`,
        $options: 'i',
      },
      category: {
        $regex: `.*${filter?.category ?? ''}.*`,
        $options: 'i',
      },
      contract: {
        $regex: `.*${filter?.contract ?? ''}.*`,
        $options: 'i',
      },
    })
      .populate([
        {
          path: 'company',
        },
        {
          path: 'create_by',
          model: 'User',
          select: ['profileData.header', 'profileData.role'],
        },
      ])

      .sort({ date: -1 });
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      let OfferFiltred = Offer;
      if (!isEmpty(filter.requiredSkills)) {
        OfferFiltred = OfferFiltred.filter((el) => {
          let exist = false;
          for (const elm of el?.requiredSkills) {
            if (filter?.requiredSkills?.includes(elm) === true) {
              exist = true;
              break;
            }
          }
          return exist;
        });
      }
      return OfferFiltred;
    }
  }

  async findOffersByCat(cat: string): Promise<any | undefined> {
    if (cat === 'all') {
      const Offer = await this.OfferModel.find()
        .populate({
          path: 'company',
        })
        .sort({ date: -1 });
      if (!Offer) {
        throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
      } else {
        return Offer;
      }
    } else {
      const Offer = await this.OfferModel.find({ category: cat })
        .populate({
          path: 'company',
        })
        .sort({ date: -1 });
      if (!Offer) {
        throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
      } else {
        return Offer;
      }
    }
  }

  async findOfferById(id: string): Promise<any | undefined> {
    const Offer = await this.OfferModel.findById({ _id: id }).populate([
      {
        path: 'company',
      },
      {
        path: 'create_by',
      },
    ]);
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async findOfferByCompanyId(companyId: string): Promise<any | undefined> {
    const Offer = await this.OfferModel.find({
      company: companyId,
    }).sort({ date: -1 });

    if (!Offer) {
      throw new HttpException('Offer Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.OfferModel.deleteMany();
    const parList = await this.OfferModel.insertMany(JSON.parse(data));
    return parList;
  }
}
