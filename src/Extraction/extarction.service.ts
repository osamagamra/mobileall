import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { ExtarctionDTO } from 'src/Extraction/dtos/extarctionDTO';
import {
  Extarction,
  ExtarctionDocument,
} from 'src/Extraction/extarction.schema';
@Injectable()
export class ExtarctionService {
  constructor(
    @InjectModel('Extarction')
    private readonly ExtarctionModule: Model<ExtarctionDocument>,
  ) {}

  async addExtarction(ExtarctionDTO: ExtarctionDTO): Promise<any> {
    try {
      const newRole = await this.ExtarctionModule.create(ExtarctionDTO);
      return newRole.save();
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateExtarction(
    id: string,
    ExtarctionDTO: ExtarctionDTO,
  ): Promise<any> {
    const Extarction = await this.ExtarctionModule.findById(id);

    if (Extarction) {
      await this.ExtarctionModule.findByIdAndUpdate(Extarction._id, {
        status: ExtarctionDTO.status || Extarction.status,
        amount: ExtarctionDTO.amount || Extarction.amount,
        date: ExtarctionDTO.date || Extarction.date,
      });
      return Extarction;
    } else {
      throw new HttpException('Extarction Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async getExtarctionByUserid(id: string): Promise<Extarction[] | undefined> {
    const Extarction = await this.ExtarctionModule.find({
      user: id,
    }).populate({
      path: 'user',
      strictPopulate: false,
    });
    if (!Extarction) {
      throw new HttpException('Extarction Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Extarction;
    }
  }

  async findExtarction(): Promise<Extarction[] | undefined> {
    const Extarction = await this.ExtarctionModule.find().populate({
      path: 'user',
      strictPopulate: false,
    });

    if (!Extarction) {
      throw new HttpException('No Extarction is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Extarction;
    }
  }
}
