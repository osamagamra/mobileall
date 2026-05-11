import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { BaremeKM, BaremeKMDocument } from './BaremeKM.schema';
import { CreateBaremeKMDTO } from './dtos/BaremeKM-dto';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { endianness } from 'os';
import * as moment from 'moment';
import { isEmpty } from 'lodash';
import { notif } from 'src/notification/dtos/notificationDTO';
import { notificationDocument } from '../notification/notification.schema';

@Injectable()
export class BaremeKMService {
  constructor(
    @InjectModel('BaremeKM')
    private readonly BaremeKMModel: Model<BaremeKMDocument>,
    @InjectModel('Notification')
    private readonly NotificationModule: Model<notificationDocument>,
  ) {}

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

  async addBaremeKM(CreateBaremeKMDTO: CreateBaremeKMDTO): Promise<any> {
    const newUser = await this.BaremeKMModel.create(CreateBaremeKMDTO);
    newUser.save();
    return newUser;
  }

  async updateBaremeKM(
    id: string,
    CreateBaremeKMDTO: CreateBaremeKMDTO,
  ): Promise<any> {
    const BaremeKM = await this.BaremeKMModel.findById(id);
    if (BaremeKM) {
      try {
        const newBaremeKM = await this.BaremeKMModel.findByIdAndUpdate(
          BaremeKM._id,
          {
            title: CreateBaremeKMDTO.title || BaremeKM.title,
            status: CreateBaremeKMDTO.status || BaremeKM.status,
            details: CreateBaremeKMDTO.details || BaremeKM.details,
          },
        );

        return newBaremeKM;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('BaremeKM Not exist', HttpStatus.NOT_FOUND);
    }
  }
  async deleteBaremeKM(id: string): Promise<BaremeKM | undefined> {
    const BaremeKM = await this.BaremeKMModel.findOneAndDelete({ _id: id });
    if (!BaremeKM) {
      throw new HttpException('BaremeKM Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }
  async findBaremeKMs(): Promise<any | undefined> {
    const BaremeKM = await this.BaremeKMModel.find();
    if (!BaremeKM) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }
  async findBaremeKM(title: string): Promise<any | undefined> {
    const BaremeKM = await this.BaremeKMModel.findOne({ title: title });

    if (!BaremeKM) {
      throw new HttpException('BaremeKM Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }

  async DupBaremeKM(instanceId: string): Promise<BaremeKM[] | undefined> {
    const BaremeKM = await this.BaremeKMModel.find({
      instanceId: '1',
    });
    if (!BaremeKM) {
      throw new HttpException('No BaremeKM is Found ', HttpStatus.NOT_FOUND);
    } else {
      const duplicatedDocs = BaremeKM.map((doc) => {
        const duplicatedDoc = doc.toObject();
        delete duplicatedDoc._id; // Remove the _id field to allow duplication

        // Apply new field values (e.g., status or other fields)
        return { ...duplicatedDoc, instanceId };
      });

      // Insert the duplicated documents into the collection
      const insertedDocs = await this.BaremeKMModel.insertMany(duplicatedDocs);

      return insertedDocs;
    }
  }

  async findBaremeKMById(id: string): Promise<any | undefined> {
    const BaremeKM = await this.BaremeKMModel.findById({ _id: id });
    if (!BaremeKM) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }
  async findBaremeKMValid(): Promise<any> {
    const BaremeKM = await this.BaremeKMModel.findOne({ status: true });
    if (!BaremeKM) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }
  async findKMByTitle(filter: any): Promise<BaremeKM[] | undefined> {
    const BaremeKM = await this.BaremeKMModel.find({
      title: {
        $regex: `.*${filter?.title ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!BaremeKM) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return BaremeKM;
    }
  }
  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.BaremeKMModel.deleteMany();
    const parList = await this.BaremeKMModel.insertMany(JSON.parse(data));
    return parList;
  }
}
