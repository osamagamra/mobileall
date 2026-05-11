import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { legalDoc, legalDocDocument } from './legalDoc.schema';
import * as _ from 'lodash';

import * as moment from 'moment';
import { legalDocDto } from './legalDocDTO';
import { isEmpty, forEach } from 'lodash';
import { UserService } from 'src/user/user.service';
import { ParListService } from 'src/configuration/parListSelect/parList.service';

@Injectable()
export class legalDocService {
  constructor(
    @InjectModel('legalDoc')
    private readonly legalDocModule: Model<legalDocDocument>,
    private readonly userService: UserService,
    private readonly parListService: ParListService,
  ) {}

  async addlegalDoc(legalDocDto: legalDocDto): Promise<any> {
    try {
      const LegalDocFelterd = await this.legalDocModule.find({
        company: legalDocDto.company,
      });

      const hasType = LegalDocFelterd.filter(
        (el) => el.documentType === legalDocDto.documentType,
      );

      if (isEmpty(hasType)) {
        const newlegalDoc = await this.legalDocModule.create(legalDocDto);
        newlegalDoc.save();
        return newlegalDoc;
      } else {
        throw new HttpException(`Error: Exist already`, HttpStatus.BAD_REQUEST);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  //test
  async UpdatelegalDoc(id: string, legalDocDto: legalDocDto): Promise<any> {
    const newlegalDoc = await this.legalDocModule.findByIdAndUpdate(
      id,
      legalDocDto,
    );
    return newlegalDoc;
  }

  async findlegalDoc(): Promise<legalDoc[] | undefined> {
    const legalDocs = await this.legalDocModule.find();
    if (!legalDocs) {
      throw new HttpException(
        'No legalDocs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return legalDocs;
    }
  }

  async findUsersLegalDoc(
    user: any,
    legalDoc: any,
    listDocType: any,
  ): Promise<any | undefined> {
    const LegalDocFelterd: any = legalDoc.filter((el: any) =>
      new Types.ObjectId(el.company).equals(user?.structure?._id),
    );
    const legalDocs = [];

    if (!_.isEmpty(LegalDocFelterd)) {
      listDocType.forEach((el) => {
        const legalDocFelterdtype = LegalDocFelterd.filter(
          (elm) => elm?.documentType === el?.parvalue,
        )[0];

        legalDocs.push({
          _id: legalDocFelterdtype?._id,
          user: user,
          date: legalDocFelterdtype?.date,
          dateofValidity: legalDocFelterdtype?.dateofValidity,
          file: legalDocFelterdtype?.file,
          documentType: legalDocFelterdtype
            ? legalDocFelterdtype?.documentType
            : el?.parvalue,
          status: legalDocFelterdtype
            ? legalDocFelterdtype?.status
            : 'not Found',
          statusDue: legalDocFelterdtype
            ? moment(
                legalDocFelterdtype?.dateofValidity,
                'YYYY-MM-DD',
              ).isValid() &&
              moment().isSameOrAfter(
                moment(legalDocFelterdtype?.dateofValidity, 'YYYY-MM-DD'),
              )
              ? 'expired'
              : 'Nexpired'
            : 'NA',
        });
      });
    }

    return {
      user: user,
      doc: _.isEmpty(LegalDocFelterd)
        ? listDocType.map((el: any) => ({
            _id: undefined,
            user: user,
            date: null,
            dateofValidity: null,
            file: 'NA',
            documentType: el?.parvalue,
            status: 'not Found',
            statusDue: 'NA',
          }))
        : legalDocs,
    };
  }

  hasCommonElement(array, scannedArray) {
    return array.some((element) => scannedArray.includes(element));
  }

  async findlegalDocByFilter(filter: any): Promise<legalDoc[] | undefined> {
    const legalDocs = await this.legalDocModule.find().populate([
      {
        path: 'user',
        populate: [
          {
            path: 'structure',
            model: 'Company',
          },
        ],
      },
    ]);
    if (!legalDocs) {
      throw new HttpException(
        'No legalDocs Done is Found for this User ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const listDocType = await this.parListService.findParListByParcode(
        'DOCTYPE',
      );
      const usersData = await this.userService.findUsersMembersFreelance();

      let users = usersData;
      if (!_.isNil(filter?.month) || !_.isEmpty(filter?.month)) {
        users = usersData.filter((user: any) => {
          if (
            (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
            moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
              moment(filter?.month, 'YYYY-MM'),
              'month',
            )
          ) {
            return true;
          } else {
            if (
              moment(filter?.month, 'YYYY-MM').isAfter(
                moment(user?.dateOfEnd, 'YYYY-MM-DD'),
                'month',
              ) ||
              moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
                moment(filter?.month, 'YYYY-MM'),
                'month',
              )
            ) {
              return false;
            } else return true;
          }
        });
      }

      if (!_.isEmpty(filter?.username)) {
        users = users.filter((user: any) =>
          user.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.username?.toLowerCase()),
        );
      }

      if (!_.isEmpty(filter?.company)) {
        users = users.filter((user: any) =>
          filter?.company?.includes(user?.structure?.name),
        );
      }

      let result = [];
      // let finalresult = [];
      if (users) {
        const arrayOfPromise = [];
        users.forEach(async (el: any) => {
          arrayOfPromise.push(
            this.findUsersLegalDoc(el, legalDocs, listDocType),
          );
        });

        await Promise.all(arrayOfPromise)
          .then((res) => {
            result = _.compact(res);

            if (!_.isEmpty(filter?.status)) {
              result = result.filter((el: any) =>
                this.hasCommonElement(
                  filter?.status,
                  el?.doc?.map((elm) => elm?.status),
                ),
              );
            }
            if (!_.isEmpty(filter?.stausDue)) {
              result = result.filter((el: any) =>
                this.hasCommonElement(
                  filter?.stausDue,
                  el?.doc?.map((elm) => elm?.statusDue),
                ),
              );
            }
          })
          .catch((err) => {
            throw new HttpException(
              'No CompRes is Found ',
              HttpStatus.NOT_FOUND,
            );
          });

        return _.sortBy(result, [
          function (o: any) {
            return String(o?.user?.profileData?.header?.username);
          },
        ]);
      } else {
        return result;
      }
    }
  }

  async findlegalDocByUserId(user: string): Promise<any | undefined> {
    const listDocType = await this.parListService.findParListByParcode(
      'DOCTYPE',
    );

    const LegalDocFelterd = await this.legalDocModule
      .find({ company: user })
      .populate([
        {
          path: 'user',
        },
      ]);

    const legalDocs = [];

    if (!_.isEmpty(LegalDocFelterd)) {
      listDocType.forEach((el) => {
        const legalDocFelterdtype = LegalDocFelterd.filter(
          (elm) => elm?.documentType === el?.parvalue,
        )[0];

        legalDocs.push({
          _id: legalDocFelterdtype?._id,
          date: legalDocFelterdtype?.date,
          dateofValidity: legalDocFelterdtype?.dateofValidity,
          file: legalDocFelterdtype?.file,
          documentType: el?.parvalue,
          status: legalDocFelterdtype?.status ?? 'not Found',
          statusDue:
            moment(
              legalDocFelterdtype?.dateofValidity,
              'DD-MM-YYYY',
            ).isValid() &&
            moment().isSameOrAfter(
              moment(legalDocFelterdtype?.dateofValidity, 'DD-MM-YYYY'),
            )
              ? 'expired'
              : 'Nexpired',
        });
      });
    }

    return {
      user: user,
      doc: _.isEmpty(LegalDocFelterd)
        ? listDocType.map((el: any) => ({
            _id: undefined,
            date: null,
            dateofValidity: null,
            file: 'NA',
            documentType: el?.parvalue,
            status: 'not Found',
            statusDue: 'NA',
          }))
        : legalDocs,
    };
  }

  async DeletelegalDoc(id: string): Promise<any | undefined> {
    const legalDoc = await this.legalDocModule.findById(id);
    await this.legalDocModule.findByIdAndDelete(id);

    const LegalDocFelterd: any = this.findlegalDocByUserId(legalDoc.user);
    return LegalDocFelterd;
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.legalDocModule.deleteMany();
    const parList = await this.legalDocModule.insertMany(JSON.parse(data));
    return parList;
  }
}
