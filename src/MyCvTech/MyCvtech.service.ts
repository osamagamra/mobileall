import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { MyCvtech, MyCvtechDocument } from './MyCvtech.schema';
import { CreateMyCvtechDTO } from './dtos/MyCvtech-dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as fs from 'fs';
import * as pdf from 'pdf-parse';
import { isEmpty, isNil } from 'lodash';
import * as _ from 'lodash';
import * as WordExtractor from 'word-extractor';
import { OfferDocument } from 'src/offer/offer.schema';

@Injectable()
export class MyCvtechService {
  constructor(
    @InjectModel('MyCvtech')
    private readonly MyCvtechModule: Model<MyCvtechDocument>,
    @InjectModel('Offer')
    private readonly OfferModel: Model<OfferDocument>,
  ) {}

  async addMyCvtech(
    createMyCvtechDTO: CreateMyCvtechDTO,
    user: string,
  ): Promise<any> {
    const OldMyCvtech = await this.MyCvtechModule.findOne({
      userId: user,
    });

    if (!OldMyCvtech) {
      const newUser = await this.MyCvtechModule.create({
        userId: user,
        MyCV: [createMyCvtechDTO],
      });

      return newUser.save();
    } else {
      const newCv = await this.MyCvtechModule.updateOne(
        { userId: user },
        { $push: { MyCV: createMyCvtechDTO } },
        { new: true },
      );

      return newCv;
    }
  }

  async DeleteMyCvtech(user: string, id: string): Promise<any> {
    const MyCvtech = await this.MyCvtechModule.findOneAndUpdate(
      { userId: user },
      { $pull: { MyCV: { _id: id } } },
      { new: true },
    );
    return MyCvtech;
  }

  async findMyCvtech(user: string): Promise<any | undefined> {
    const MyCvtech = await this.MyCvtechModule.findOne({ userId: user });
    if (!MyCvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return MyCvtech;
    }
  }

  async findMyCvtechById(id: string): Promise<any | undefined> {
    const MyCvtech = await this.MyCvtechModule.findById({ _id: id });
    if (!MyCvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return MyCvtech;
    }
  }
}
