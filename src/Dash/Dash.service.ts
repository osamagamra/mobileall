import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { Dash, DashDocument } from './Dash.schema';

import * as moment from 'moment';
import { DashDto } from './DashDTO';
import { isEmpty, isNil } from 'lodash';

@Injectable()
export class DashService {
  constructor(
    @InjectModel('Dash')
    private readonly DashModule: Model<DashDocument>,
  ) {}

  async addDash(DashDto: DashDto): Promise<any> {
    try {
      await this.DashModule.deleteMany({
        month: DashDto.month,
        type: DashDto.type,
      });

      const newDash = await this.DashModule.create(DashDto);
      newDash.save();

      return newDash;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  //test
  async UpdateDash(id: string, DashDto: DashDto): Promise<any> {
    const newDash = await this.DashModule.findByIdAndUpdate(id, DashDto);
    return newDash;
  }

  async findDash(): Promise<Dash[] | undefined> {
    const Dashs = await this.DashModule.find().populate({
      path: 'listOfMargesUsers',
      populate: [
        {
          path: 'userId',
          model: 'User',
        },
      ],
    });
    if (!Dashs) {
      throw new HttpException(
        'No Dashs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Dashs;
    }
  }
  async findDashByFilter(filter: any): Promise<any | undefined> {
    const Dashs = await this.DashModule.findOne({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      type: {
        $regex: `${filter?.type ?? ''}.*`,
        $options: 'i',
      },
    }).populate({
      path: 'listOfMargesUsers',
      populate: [
        {
          path: 'userId',
          model: 'User',
        },
      ],
    });
    if (!Dashs) {
      throw new HttpException(
        'No Dashs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Dashs;
    }
  }

  async findDashByFilterAll(filter: any): Promise<any | undefined> {
    const Dashs = await this.DashModule.findOne({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      type: 'portage',
    })
      .populate({
        path: 'listOfMargesUsers',
        populate: [
          {
            path: 'userId',
            model: 'User',
          },
        ],
      })
      .lean();
    const DashsFreelance = await this.DashModule.findOne({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      type: {
        $regex: 'freelance',
        $options: 'i',
      },
    })
      .populate({
        path: 'listOfMargesUsers',
        populate: [
          {
            path: 'userId',
            model: 'User',
          },
        ],
      })
      .lean();
    const DashsCDI = await this.DashModule.findOne({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      type: 'CDI',
    })
      .populate({
        path: 'listOfMargesUsers',
        populate: [
          {
            path: 'userId',
            model: 'User',
          },
        ],
      })
      .lean();

    if (!Dashs) {
      throw new HttpException(
        'No Dashs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return {
        Dashs: {
          ...Dashs,
          listOfMargesUsers: Dashs.listOfMargesUsers.filter((el: any) => {
            if (
              (isNil(el?.userId?.dateOfEnd) ||
                isEmpty(el?.userId?.dateOfEnd)) &&
              moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
                moment(filter?.month, 'YYYY-MM'),
                'month',
              )
            ) {
              return true;
            } else {
              if (
                moment(filter?.month, 'YYYY-MM').isAfter(
                  moment(el?.userId?.dateOfEnd, 'YYYY-MM-DD'),
                  'month',
                ) ||
                moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isAfter(
                  moment(filter?.month, 'YYYY-MM'),
                  'month',
                )
              ) {
                return false;
              } else return true;
            }
          }),
        },
        DashsFreelance: {
          ...DashsFreelance,
          listOfMargesUsers: DashsFreelance.listOfMargesUsers.filter(
            (el: any) => {
              if (
                (isNil(el?.userId?.dateOfEnd) ||
                  isEmpty(el?.userId?.dateOfEnd)) &&
                moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
                  moment(filter?.month, 'YYYY-MM'),
                  'month',
                )
              ) {
                return true;
              } else {
                if (
                  moment(filter?.month, 'YYYY-MM').isAfter(
                    moment(el?.userId?.dateOfEnd, 'YYYY-MM-DD'),
                    'month',
                  ) ||
                  moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isAfter(
                    moment(filter?.month, 'YYYY-MM'),
                    'month',
                  )
                ) {
                  return false;
                } else return true;
              }
            },
          ),
        },
        DashsCDI: {
          ...DashsCDI,
          listOfMargesUsers: DashsCDI.listOfMargesUsers.filter((el: any) => {
            if (
              (isNil(el?.userId?.dateOfEnd) ||
                isEmpty(el?.userId?.dateOfEnd)) &&
              moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
                moment(filter?.month, 'YYYY-MM'),
                'month',
              )
            ) {
              return true;
            } else {
              if (
                moment(filter?.month, 'YYYY-MM').isAfter(
                  moment(el?.userId?.dateOfEnd, 'YYYY-MM-DD'),
                  'month',
                ) ||
                moment(el?.userId?.dateOfStart, 'YYYY-MM-DD').isAfter(
                  moment(filter?.month, 'YYYY-MM'),
                  'month',
                )
              ) {
                return false;
              } else return true;
            }
          }),
        },
      };
    }
  }

  async findDashByMonth(month: string): Promise<any | undefined> {
    const Dashs = await this.DashModule.find({
      month: {
        $regex: `${month ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!Dashs) {
      throw new HttpException(
        'No Dashs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return Dashs;
    }
  }
  async findDashByYear(filter: any): Promise<any | undefined> {
    const Dashs = await this.DashModule.find({
      month: {
        $regex: `${filter?.month ?? ''}.*`,
        $options: 'i',
      },
      type: {
        $regex: `${filter?.type ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!Dashs) {
      return [];
    } else {
      return Dashs;
    }
  }

  async DeleteDash(id: string): Promise<any | undefined> {
    const variableDePaie = await this.DashModule.deleteMany();
    return variableDePaie;
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.DashModule.deleteMany();
    const parList = await this.DashModule.insertMany(JSON.parse(data));
    return parList;
  }
}
