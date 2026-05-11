import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import * as moment from 'moment';
import { Model } from 'mongoose';
import { craConfig, craConfigDocument } from './craConfig.schema';
import { craConfigDTO } from './dtos/craConfigDTO';
import { CompanyService } from 'src/company/company.service';

@Injectable()
export class CraConfigService {
  constructor(
    @InjectModel('CraConfig')
    private readonly craConfigModule: Model<craConfigDocument>,
    private readonly companyService: CompanyService,
  ) {}

  async addcraConfig(craConfigDTO: craConfigDTO): Promise<any> {
    const craConfig = await this.craConfigModule.findOne({
      userId: craConfigDTO.userId,
    });
    if (!craConfig) {
      try {
        const newCraConfig = await this.craConfigModule.create(craConfigDTO);
        return newCraConfig.save();
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'ConfigCRA already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async updatecraConfig(id: string, craConfigDTO: craConfigDTO): Promise<any> {
    let craConfig = await this.craConfigModule.findById(id);

    if (craConfig) {
      try {
        craConfig = await this.craConfigModule.findByIdAndUpdate(
          craConfig._id,
          {
            extendedProps:
              craConfigDTO.extendedProps ?? craConfig.extendedProps,
            client: craConfigDTO.client ?? craConfig.client,
            clientCompanyRef:
              craConfigDTO?.clientCompanyRef ?? craConfig?.clientCompanyRef,
            parcodeactivity:
              craConfigDTO.parcodeactivity ?? craConfig.parcodeactivity,
            parcodecategorie:
              craConfigDTO.parcodecategorie ?? craConfig.parcodecategorie,
            categorywithcolors:
              craConfigDTO.categorywithcolors ?? craConfig.categorywithcolors,
            userId: craConfigDTO.userId,
          },
        );

        return craConfig;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('CraConfig Not exist', HttpStatus.NOT_FOUND);
    }
  }
  async updatecraConfigClientByUSerId(
    userId: string,
    client: string,
  ): Promise<any> {
    const clientLabel = await this.companyService.findCompanyById(client);
    try {
      const craConfig = await this.craConfigModule.findOneAndUpdate(
        { userId: userId },
        {
          clientCompanyRef: client,
          client: clientLabel.name,
        },
      );

      return craConfig;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findCraConfigByUserId(userId: string): Promise<craConfig | undefined> {
    const craConfig = await this.craConfigModule
      .findOne({ userId: userId })
      .populate([
        {
          path: 'userId',
          model: 'User',
          select: ['profileData.header', 'profileData.userAbout'],
        },
        {
          path: 'clientCompanyRef',
          model: 'Company',
        },
      ]);

    if (!craConfig) {
      throw new HttpException('CraConfig Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return craConfig;
    }
  }

  async findAllCraConfig(): Promise<craConfig[] | undefined> {
    const craConfig = await this.craConfigModule.find().populate([
      {
        path: 'userId',
        model: 'User',
        select: 'profileData.userAbout',
      },
      {
        path: 'clientCompanyRef',
        model: 'Company',
      },
    ]);
    if (!craConfig) {
      throw new HttpException('No CraConfig is Found ', HttpStatus.NOT_FOUND);
    } else {
      return craConfig;
    }
  }

  async deleteCraConfig(id: string): Promise<craConfig | undefined> {
    const craConfig = await this.craConfigModule.findOneAndDelete({ _id: id });
    if (!craConfig) {
      throw new HttpException('CraConfig Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return craConfig;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.craConfigModule.deleteMany();
    const parList = await this.craConfigModule.insertMany(JSON.parse(data));
    return parList;
  }
}
