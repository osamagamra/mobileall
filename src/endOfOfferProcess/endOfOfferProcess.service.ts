import { Injectable, forwardRef, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { EndOfOfferProcessDTO } from 'src/endOfOfferProcess/dtos/EndOfOfferProcessDTO';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { EndOfOfferProcessDocument } from 'src/endOfOfferProcess/endOfOfferProcess.schema';
import moment from 'moment';
import { CooptEngineService } from 'src/coopt-engine/coopt-engine.service';
import { UserService } from 'src/user/user.service';

@Injectable()
export class EndOfOfferProcessService {
  constructor(
    @InjectModel('endOfOfferProcess')
    private readonly EndOfOfferProcessModel: Model<EndOfOfferProcessDocument>,
    @Inject(forwardRef(() => CooptEngineService))
    private readonly cooptEngineService: CooptEngineService,
    private readonly userService: UserService,
  ) {}

  async addendOfOfferProcess(
    EndOfOfferProcessDTO: EndOfOfferProcessDTO,
  ): Promise<any> {
    const endOfOfferProcess = await this.EndOfOfferProcessModel.findOne({
      userId: EndOfOfferProcessDTO.userId,
    });
    let newEndOfOfferProcess;
    if (endOfOfferProcess) {
      newEndOfOfferProcess =
        await this.EndOfOfferProcessModel.findByIdAndUpdate(
          endOfOfferProcess._id,
          {
            userId: EndOfOfferProcessDTO.userId,
            nbdays: EndOfOfferProcessDTO.nbdays,
            description: EndOfOfferProcessDTO.description,
            descriptionAdmin: '',
            status: 'pending',
          },
        );
    } else {
      newEndOfOfferProcess = await this.EndOfOfferProcessModel.create(
        EndOfOfferProcessDTO,
      );
      newEndOfOfferProcess.save();
    }
    await this.userService.updateUserrestricted(
      EndOfOfferProcessDTO.userId,
      false,
    );
    return newEndOfOfferProcess;
  }

  async addendOfOfferProcessUserByAdmin(
    EndOfOfferProcessDTO: EndOfOfferProcessDTO,
  ): Promise<any> {
    const newEndOfOfferProcess = await this.EndOfOfferProcessModel.create({
      ...EndOfOfferProcessDTO,
      status: 'validated',
    });

    return newEndOfOfferProcess;
  }

  async getByUserId(userId: string): Promise<any | undefined> {
    const Offer = await this.EndOfOfferProcessModel.findOne({
      userId: userId,
    }).populate([
      {
        path: 'userId',
        select: 'profileData',
        populate: [
          { path: 'offer', model: 'Offer' },
          {
            path: 'client',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async getValidByUserId(userId: string): Promise<any | undefined> {
    const Offer = await this.EndOfOfferProcessModel.findOne({
      userId: userId,
      status: 'validated',
    }).populate([
      {
        path: 'userId',
        select: 'profileData',
        populate: [
          { path: 'offer', model: 'Offer' },
          {
            path: 'client',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }

  async UpdateStatus(
    id: string,
    status: string,
    descriptionAdmin: any | '',
  ): Promise<any | undefined> {
    try {
      const Offer = await this.EndOfOfferProcessModel.findByIdAndUpdate(id, {
        status: status,
        descriptionAdmin: descriptionAdmin.descriptionAdmin,
      });

      const OfferId = await this.EndOfOfferProcessModel.findById(id);

      if (OfferId && status === 'rejected') {
        await this.userService.updateUserrestricted(
          String(OfferId.userId),
          true,
        );
      } else {
        const endofprocess = await this.cooptEngineService.endofprocess(
          String(OfferId.userId),
        );

        await this.userService.updateUserrestricted(
          String(OfferId.userId),
          false,
        );
      }

      if (!Offer) {
        throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
      } else {
        return Offer;
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async getAll(): Promise<any | undefined> {
    const Offer = await this.EndOfOfferProcessModel.find().populate([
      {
        path: 'userId',
        select: 'profileData',
        populate: [
          { path: 'offer', model: 'Offer' },
          {
            path: 'client',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }
}
