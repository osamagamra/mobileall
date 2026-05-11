import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { DashCompRes, DashCompResDocument } from './DashCompRes.schema';

import * as moment from 'moment';
import { DashCompResDto } from './DashCompResDTO';
import _, { isEmpty, sumBy } from 'lodash';

@Injectable()
export class DashCompResService {
  constructor(
    @InjectModel('DashCompRes')
    private readonly DashCompResModule: Model<DashCompResDocument>,
  ) {}

  async addOrUpdateDashCompRes(DashCompResDto: DashCompResDto): Promise<any> {
    try {
      const DashCompRess = await this.DashCompResModule.findOne({
        year: DashCompResDto.year,
      });

      if (DashCompRess) {
        const exist = DashCompRess?.list.filter(
          (ele) => DashCompResDto?.list[0]?.month === ele.month,
        );

        if (isEmpty(exist)) {
          const newDashCompRes = await this.DashCompResModule.updateOne(
            { _id: DashCompRess._id },
            { $push: { list: DashCompResDto?.list[0] } },
            { new: true },
          );

          return newDashCompRes;
        } else {
          const newDashCompRes = await this.DashCompResModule.updateOne(
            { _id: DashCompRess._id },
            { $set: { 'list.$[t]': DashCompResDto?.list[0] } },
            { arrayFilters: [{ 't.month': DashCompResDto?.list[0]?.month }] },
          );

          return newDashCompRes;
        }
      } else {
        const newDashCompRes = await this.DashCompResModule.create(
          DashCompResDto,
        );
        newDashCompRes.save();

        return newDashCompRes;
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  //test
  async UpdateDashCompRes(
    id: string,
    DashCompResDto: DashCompResDto,
  ): Promise<any> {
    const newDashCompRes = await this.DashCompResModule.findByIdAndUpdate(
      id,
      DashCompResDto,
    );
    return newDashCompRes;
  }

  async findDashCompRes(): Promise<DashCompRes[] | undefined> {
    const DashCompRess = await this.DashCompResModule.find();
    if (!DashCompRess) {
      throw new HttpException(
        'No DashCompRess Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return DashCompRess;
    }
  }
  async findDashCompResByFilter(filter: any): Promise<any | undefined> {
    const DashCompRess = await this.DashCompResModule.findOne({
      year: {
        $regex: `${filter?.year ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!DashCompRess) {
      throw new HttpException(
        'No DashCompRess Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const DashCompRessByMonth = DashCompRess?.list.filter(
        (ele) => filter?.month === ele?.month,
      )[0];

      const Total_TTC_Annual = sumBy(DashCompRess?.list, function (o: any) {
        return Number(o?.total_TTC);
      });
      const TotalCA_HT_Annual = sumBy(DashCompRess?.list, function (o: any) {
        return Number(o?.total_HT);
      });
      const Total_Marge_Annual = sumBy(DashCompRess?.list, function (o: any) {
        return Number(o?.total_Marge);
      });

      return {
        DashCompRessByMonth,
        Total_TTC_Annual,
        TotalCA_HT_Annual,
        Total_Marge_Annual,
      };
    }
  }
  async findDashCompResByYear(year: any): Promise<any | undefined> {
    const DashCompRess = await this.DashCompResModule.findOne({
      year: {
        $regex: `${year ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!DashCompRess) {
      throw new HttpException(
        'No DashCompRess Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return DashCompRess?.list;
    }
  }

  async DeleteDashCompRes(id: string): Promise<any | undefined> {
    const variableDePaie = await this.DashCompResModule.deleteMany();
    return variableDePaie;
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.DashCompResModule.deleteMany();
    const parList = await this.DashCompResModule.insertMany(JSON.parse(data));
    return parList;
  }
}
