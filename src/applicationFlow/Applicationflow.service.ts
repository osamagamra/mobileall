// import { Injectable } from '@nestjs/common';

// @Injectable()
// export class ApplicationFlowService {}
import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import {
  ApplicationFlow,
  ApplicationFlowDocument,
} from 'src/applicationFlow/Applicationflow.schema';
import { CreateApplicationFlowDTO } from 'src/applicationFlow/dtos/Applicationflow.dto';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as _ from 'lodash';
@Injectable()
export class ApplicationFlowService {
  constructor(
    @InjectModel('ApplicationFlow')
    private readonly ApplicationFlowModel: Model<ApplicationFlowDocument>,
  ) {}

  async addApplicationFlow(
    CreateApplicationFlowDTO: CreateApplicationFlowDTO,
  ): Promise<any> {
    const OldApplicationFlow = await this.ApplicationFlowModel.findOne({
      companyId: CreateApplicationFlowDTO.companyId,
      Applicationflow: CreateApplicationFlowDTO.flow,
    });

    if (!OldApplicationFlow) {
      try {
        const newUser = await this.ApplicationFlowModel.create(
          CreateApplicationFlowDTO,
        );

        return newUser.save();
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'ApplicationFlow already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async updateApplicationFlow(
    id: string,
    CreateApplicationFlowDTO: CreateApplicationFlowDTO,
  ): Promise<any> {
    const ApplicationFlow = await this.ApplicationFlowModel.findById(id);

    if (ApplicationFlow) {
      try {
        const newApplicationFlow =
          await this.ApplicationFlowModel.findByIdAndUpdate(
            ApplicationFlow._id,
            {
              companyId:
                CreateApplicationFlowDTO.companyId || ApplicationFlow.companyId,
              flow: CreateApplicationFlowDTO.flow || ApplicationFlow.flow,
            },
          );
        return newApplicationFlow;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'ApplicationFlow Not exist',
        HttpStatus.NOT_FOUND,
      );
    }
  }
  async deleteApplicationFlow(
    id: string,
  ): Promise<ApplicationFlow | undefined> {
    const ApplicationFlow = await this.ApplicationFlowModel.findOneAndDelete({
      _id: id,
    });
    if (!ApplicationFlow) {
      throw new HttpException(
        'ApplicationFlow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationFlow;
    }
  }
  async findApplicationFlows(): Promise<any | undefined> {
    const ApplicationFlow = await this.ApplicationFlowModel.find().populate({
      path: 'companyId',
    });
    if (!ApplicationFlow) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ApplicationFlow;
    }
  }
  async findApplicationFlowByCompanyId(
    companyId: string,
  ): Promise<any | undefined> {
    const ApplicationFlow = await this.ApplicationFlowModel.find({
      company: companyId,
    }).sort({ date: -1 });

    if (!ApplicationFlow) {
      throw new HttpException(
        'ApplicationFlow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationFlow;
    }
  }
  async findApplicationFlowById(id: string): Promise<any | undefined> {
    const ApplicationFlow = await this.ApplicationFlowModel.findById({
      _id: id,
    });
    if (!ApplicationFlow) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ApplicationFlow;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.ApplicationFlowModel.deleteMany();
    const parList = await this.ApplicationFlowModel.insertMany(
      JSON.parse(data),
    );
    return parList;
  }
  async findFlowByCompanyName(
    filter: any,
  ): Promise<ApplicationFlow[] | undefined> {
    const flows = await this.ApplicationFlowModel.find().populate({ path: "companyId" });
    const fiteredflow = flows.filter((el: any) => _.lowerCase(el.companyId.name).includes(_.lowerCase(filter.name)))


    if (!fiteredflow) {
      throw new HttpException('No Data Found', HttpStatus.NOT_FOUND);
    } else {
      return fiteredflow;
    }
  }
}
