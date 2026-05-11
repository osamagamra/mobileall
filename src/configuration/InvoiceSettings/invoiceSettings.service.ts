import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import { Model, Types } from 'mongoose';
import { invoiceSettingsSchemaDocument } from 'src/configuration/InvoiceSettings/invoiceSettings.schema';
import {
  invoiceSettings,
  purchaseorderList,
} from 'src/configuration/InvoiceSettings/dtos/invoiceSettingsDTO';

@Injectable()
export class InvoiceSettingsService {
  constructor(
    @InjectModel('InvoiceSettings')
    private readonly invoiceSettingsModule: Model<invoiceSettingsSchemaDocument>,
  ) {}

  async saveinvoiceSettings(invoiceSettingsDTO: invoiceSettings): Promise<any> {
    try {
      const newinvoiceSettings = await this.invoiceSettingsModule.create(
        invoiceSettingsDTO,
      );
      return newinvoiceSettings.save();
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateinvoiceSettings(
    id: string,
    invoiceSettingsDTO: invoiceSettings,
  ): Promise<any> {
    const invoiceSettings = await this.invoiceSettingsModule.findById(id);
    try {
      const newinvoiceSettings =
        await this.invoiceSettingsModule.findByIdAndUpdate(id, {
          currentCompany:
            invoiceSettingsDTO?.currentCompany ??
            invoiceSettings?.currentCompany,
          defaultFooter:
            invoiceSettingsDTO?.defaultFooter ?? invoiceSettings?.defaultFooter,
          defaultFooterAffacturage:
            invoiceSettingsDTO?.defaultFooterAffacturage ??
            invoiceSettings?.defaultFooterAffacturage,
          relanceTemplate1:
            invoiceSettingsDTO?.relanceTemplate1 ??
            invoiceSettings?.relanceTemplate1,

          relanceTemplate2:
            invoiceSettingsDTO?.relanceTemplate2 ??
            invoiceSettings?.relanceTemplate2,

          relanceTemplate3:
            invoiceSettingsDTO?.relanceTemplate3 ??
            invoiceSettings?.relanceTemplate3,

          defaultMail:
            invoiceSettingsDTO?.defaultMail ?? invoiceSettings?.defaultMail,

          purchaseorderListConfig:
            invoiceSettingsDTO?.purchaseorderListConfig ??
            invoiceSettings?.purchaseorderListConfig,

          enabled: invoiceSettingsDTO?.enabled ?? invoiceSettings?.enabled,
          settingsName:
            invoiceSettingsDTO?.settingsName ?? invoiceSettings?.settingsName,
        });
      return newinvoiceSettings;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findinvoiceSettingsBymodule(module: string): Promise<any | undefined> {
    const invoiceSettings = await this.invoiceSettingsModule.findOne({
      module: module,
    });
    return invoiceSettings;
  }

  async findAllinvoiceSettings(): Promise<invoiceSettings[] | undefined> {
    const invoiceSettings = await this.invoiceSettingsModule.find();
    if (!invoiceSettings) {
      throw new HttpException(
        'No invoiceSettings is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return invoiceSettings;
    }
  }

  async findinvoiceSettingsEnabled(): Promise<invoiceSettings | undefined> {
    const invoiceSettings = await this.invoiceSettingsModule.findOne({
      enabled: true,
    });
    if (!invoiceSettings) {
      throw new HttpException(
        'No invoiceSettings is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return invoiceSettings;
    }
  }

  async addinvoiceSettingsPurOrder(
    userPo: purchaseorderList,
  ): Promise<invoiceSettings | undefined> {
    const invoiceSettings = await this.invoiceSettingsModule.findOne({
      enabled: true,
    });
    if (!invoiceSettings) {
      throw new HttpException(
        'No invoiceSettings is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const userPurOrder: any = invoiceSettings.purchaseorderListConfig;
      const exist = userPurOrder.find((el: any) =>
        new Types.ObjectId(el.user).equals(new Types.ObjectId(userPo.user)),
      );

      if (!exist) {
        const invoice = await this.invoiceSettingsModule.findOneAndUpdate(
          { _id: invoiceSettings._id },
          {
            $push: {
              purchaseorderListConfig: userPo,
            },
          },
          { new: true },
        );

        return invoice;
      } else {
        const Oldinvoice = await this.invoiceSettingsModule.findOneAndUpdate(
          { _id: invoiceSettings._id },
          {
            $pull: {
              purchaseorderListConfig: {
                purchaseorder: exist.purchaseorder,
                user: exist.user,
              },
            },
          },
          { new: true },
        );

        const invoice = await this.invoiceSettingsModule.findOneAndUpdate(
          { _id: invoiceSettings._id },
          {
            $push: {
              purchaseorderListConfig: userPo,
            },
          },
          { new: true },
        );

        return invoice;
      }
    }
  }

  async deleteinvoiceSettings(
    id: string,
  ): Promise<invoiceSettings | undefined> {
    const invoiceSettings = await this.invoiceSettingsModule.findOneAndDelete({
      _id: id,
    });
    if (!invoiceSettings) {
      throw new HttpException(
        'invoiceSettings Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return invoiceSettings;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.invoiceSettingsModule.deleteMany();
    const parList = await this.invoiceSettingsModule.insertMany(
      JSON.parse(data),
    );
    return parList;
  }
}
