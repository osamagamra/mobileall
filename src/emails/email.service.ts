import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Email, EmailDocument } from './email.schema';
import { EmailDTO } from './dtos/email-dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { Configemail, ConfigemailDocument } from './Configemail.schema';
import { EmailConfigDTO } from './dtos/Configemail-dtos';
import * as moment from 'moment';
import { GroupemailDTO } from './dtos/Groupemail-dtos';
import { Groupemail, GroupemailDocument } from './Groupemail.schema';
import { GlobalVarService } from 'src/configuration/globalVariableSettings/globalVar.service';

@Injectable()
export class EmailService {
  constructor(
    @InjectModel('Email')
    private readonly EmailModel: Model<EmailDocument>,
    @InjectModel('Configemail')
    private readonly ConfigemailModel: Model<ConfigemailDocument>,
    @InjectModel('Groupemail')
    private readonly GroupemailModel: Model<GroupemailDocument>,
    private readonly globalVarService: GlobalVarService,
  ) {}

  async addEmail(EmailDTO: EmailDTO): Promise<any> {
    try {
      const email = await this.EmailModel.create(EmailDTO);
      email.save();
      return email;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async getSentEmail(email: string): Promise<Email> {
    const myemail = await this.EmailModel.find({
      'from.email': email,
    }).populate([
      {
        path: 'replies',
        strictPopulate: false,
      },
    ]);

    if (!myemail[0]) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return myemail[0];
    }
  }

  async getMyEmail(email: string): Promise<Email> {
    const myemail = await this.EmailModel.find({ 'to.email': email }).populate([
      {
        path: 'replies',
        strictPopulate: false,
      },
    ]);

    if (!myemail[0]) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return myemail[0];
    }
  }

  async updateEmail(id: string, EmailDTO: EmailDTO): Promise<Email> {
    const email = await this.EmailModel.findByIdAndUpdate(id, { ...EmailDTO });

    if (!email) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async updateEmailAddReplay(id: string, EmailDTO: EmailDTO): Promise<any> {
    const newReplayMail = await this.EmailModel.create(EmailDTO);

    if (newReplayMail) {
      const email = await this.EmailModel.findById(id);
      if (email) {
        const replay = email?.replies;
        replay.push(newReplayMail?._id);
        email.replies = replay;
        email.save();
      }
    } else {
      throw new HttpException(
        'EmailReplay can not be created ',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async updateEmailLabel(id: string, label: string[]): Promise<Email> {
    const email = await this.EmailModel.findByIdAndUpdate(id, { label: label });

    if (!email) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async updateEmailsLabel(ids: any, labeltoadd: string): Promise<any> {
    ids?.emailIds.map(async (id: any) => {
      const email = await this.EmailModel.findById(id);
      const labelIndex = email.labels.indexOf(labeltoadd);
      if (labelIndex === -1) email.labels.push(labeltoadd);
      else email.labels.splice(labelIndex, 1);
      email.save();
    });

    if (!ids) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ids;
    }
  }

  async updateEmailsStatus(ids: any): Promise<any> {
    ids?.emailIds.map(async (id: any) => {
      const email = await this.EmailModel.findByIdAndUpdate(id, {
        isRead: true,
      });
    });

    if (!ids) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ids;
    }
  }

  async getEmail(id: string): Promise<Email> {
    const email = await this.EmailModel.findById(id).populate([
      {
        path: 'replies',
        strictPopulate: false,
      },
    ]);

    if (!email) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async getAllEmail(): Promise<Email[]> {
    const email = await this.EmailModel.find({ isReplay: false }).populate([
      {
        path: 'replies',
        strictPopulate: false,
      },
    ]);

    if (!email) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async deleteEmail(id: string): Promise<Email | undefined> {
    const email = await this.EmailModel.findOneAndDelete({ _id: id });
    if (!email) {
      throw new HttpException('Interview Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async deleteAllEmail(ids: any): Promise<any | undefined> {
    ids?.emailIds.map(async (id: any) => {
      const email = await this.EmailModel.findOneAndDelete({ _id: id });
    });

    if (!ids) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return ids;
    }
  }

  //***************** Confg ****************************************/

  async addconfigEmail(EmailConfigDTO: EmailConfigDTO): Promise<any> {
    const email = await this.ConfigemailModel.create(EmailConfigDTO);
    return email.save();
  }

  async DupEmailConfig(instanceId: string): Promise<any[] | undefined> {
    const EmailConfig = await this.ConfigemailModel.find({
      instanceId: '1',
    });
    if (!EmailConfig) {
      throw new HttpException('No EmailConfig is Found ', HttpStatus.NOT_FOUND);
    } else {
      const duplicatedDocs = EmailConfig.map((doc) => {
        const duplicatedDoc = doc.toObject();
        delete duplicatedDoc._id; // Remove the _id field to allow duplication

        // Apply new field values (e.g., status or other fields)
        return { ...duplicatedDoc, instanceId };
      });

      // Insert the duplicated documents into the collection
      const insertedDocs = await this.ConfigemailModel.insertMany(
        duplicatedDocs,
      );

      return insertedDocs;
    }
  }

  async deleteconfigEmail(id: string): Promise<any> {
    const email = await this.ConfigemailModel.findByIdAndDelete(id);
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async getconfigEmail(): Promise<Configemail[]> {
    const email = await this.ConfigemailModel.find();
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }
  async getconfigEmailByname(name: string): Promise<any> {
    const email = await this.ConfigemailModel.findOne({ name: name });
    const header_mail = await this.ConfigemailModel.findOne({
      name: 'DEFAULT_HEADER',
    });
    const footer_mail = await this.ConfigemailModel.findOne({
      name: 'DEFAULT_FOOTER',
    });
    const services = await this.globalVarService.findglobalVarBymodule(
      'EmailService',
    );

    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return {
        body: email,
        header: header_mail?.core,
        footer: footer_mail?.core,
        services: services,
      };
    }
  }
  async getconfigEmailBynameMailing(name: string): Promise<any> {
    const email = await this.ConfigemailModel.findOne({ name: name });
    if (!email) {
      return email;
    } else {
      return email;
    }
  }

  async getconfigEmailbyid(id: string): Promise<any> {
    const email = await this.ConfigemailModel.findById(id);
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async UpdateconfigEmail(
    id: string,
    EmailConfigDTO: EmailConfigDTO,
  ): Promise<any> {
    const email = await this.ConfigemailModel.findByIdAndUpdate(id, {
      core: EmailConfigDTO.core,
      name: EmailConfigDTO.name,
      status: EmailConfigDTO.status,
      subject: EmailConfigDTO.subject,
      description: EmailConfigDTO.description,
    });
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  //***************** Group ****************************************/

  async addGroupEmail(GroupemailDTO: GroupemailDTO): Promise<any> {
    const emailbyUser = await this.GroupemailModel.findOne({
      userId: GroupemailDTO.userId,
    });
    if (!emailbyUser) {
      const email = await this.GroupemailModel.create(GroupemailDTO);
      return email.save();
    } else {
      const groupmail = emailbyUser.groupList.find(
        (el) => el.name === GroupemailDTO.groupList[0].name,
      );

      if (!groupmail) {
        const email = await this.GroupemailModel.findOneAndUpdate(
          { _id: emailbyUser._id },
          {
            $push: {
              groupList: GroupemailDTO.groupList[0],
            },
          },
          { new: true },
        );
        return email;
      } else {
        const email = await this.GroupemailModel.findOneAndUpdate(
          { _id: emailbyUser._id },
          {
            $push: {
              groupList: {
                ...GroupemailDTO.groupList[0],
                name: `${GroupemailDTO.groupList[0].name} copy ${emailbyUser.groupList.length}`,
                emails: GroupemailDTO.groupList[0].emails,
                emailNotMembers: GroupemailDTO?.groupList[0]?.emailNotMembers,
              },
            },
          },
          { new: true },
        );

        return email;
      }
    }
  }

  async deleteGroupEmail(id: string, name: string): Promise<any> {
    const email = await this.GroupemailModel.updateOne(
      { _id: id },
      { $pull: { groupList: { name } } },
      { new: true },
    );

    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async getGroupEmail(): Promise<Groupemail[]> {
    const email = await this.GroupemailModel.find();
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }
  async getGroupEmailByUserId(user: string): Promise<Groupemail> {
    const email = await this.GroupemailModel.findOne({ userId: user });
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async getGroupEmailbyid(id: string): Promise<any> {
    const email = await this.GroupemailModel.findById(id);
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async UpdateGroupEmail(
    id: string,
    GroupemailDTO: GroupemailDTO,
  ): Promise<any> {
    const email = await this.GroupemailModel.updateOne(
      { _id: id },
      { $set: { 'groupList.$[t]': GroupemailDTO.groupList[0] } },
      { arrayFilters: [{ 't.name': GroupemailDTO.groupList[0].name }] },
    );
    if (!email) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return email;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.ConfigemailModel.deleteMany();
    const parList = await this.ConfigemailModel.insertMany(JSON.parse(data));
    return parList;
  }
}
