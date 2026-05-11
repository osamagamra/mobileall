import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { CreateRecSystemDTO } from './dtos/recSystem-dto';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { RecSystemDocument } from './recSystem.schema';

@Injectable()
export class RecSystemService {
  constructor(
    @InjectModel('RecSystem')
    private readonly RecSystemModel: Model<RecSystemDocument>,
  ) {}

  async addRecSystem(createRecSystemDTO: CreateRecSystemDTO): Promise<any> {
    const existRecSystem = await this.RecSystemModel.findOne({
      userId: createRecSystemDTO.userId,
      type: createRecSystemDTO.type,
    });

    if (existRecSystem) {
      try {
        const newtitleOffer = existRecSystem.titleOffer;
        newtitleOffer.push(createRecSystemDTO.titleOffer);

        const newcontractType = existRecSystem.contractType;
        newcontractType.push(createRecSystemDTO.contractType);

        const newtypeoffer = existRecSystem.typeoffer;
        newtypeoffer.push(createRecSystemDTO.typeoffer);

        const newnbexp = existRecSystem.nbexp;
        newnbexp.push(createRecSystemDTO.nbexp);

        const newcategory = existRecSystem.category;
        newcategory.push(createRecSystemDTO.category);

        const newRecSystem = await this.RecSystemModel.findOneAndUpdate(
          {
            id: existRecSystem._id,
          },
          {
            titleOffer: newtitleOffer,
            contractType: newcontractType,
            typeoffer: newtypeoffer,
            nbexp: newnbexp,
            category: newcategory,
          },
        );
        return newRecSystem;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      const newRecSystem = await this.RecSystemModel.create(createRecSystemDTO);
      return newRecSystem.save();
    }
  }

  async getByUserId(userId: string): Promise<any | undefined> {
    const Offer = await this.RecSystemModel.findOne({ userId: userId });
    if (!Offer) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Offer;
    }
  }
}
