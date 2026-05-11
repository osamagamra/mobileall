import { HttpException, HttpStatus, Injectable, Module } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import { Model } from 'mongoose';
import { globalVar, globalVarDocument } from './globalVar.schema';
import { globalVarDTO } from './dtos/globalVarDTO';

@Injectable()
export class GlobalVarService {
  constructor(
    @InjectModel('GlobalVar')
    private readonly globalVarModule: Model<globalVarDocument>,
  ) {}

  async saveglobalVar(globalVarDTO: globalVarDTO): Promise<any> {
    const globalVar = await this.globalVarModule.findOne({
      module: globalVarDTO.module,
    });

    if (!globalVar) {
      try {
        const newglobalVar = await this.globalVarModule.create(globalVarDTO);
        return newglobalVar.save();
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      const newglobalVar = await this.globalVarModule.findByIdAndUpdate(
        globalVar._id,
        {
          variables: globalVarDTO.variables,
        },
      );
      return newglobalVar;
    }
  }
  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.globalVarModule.deleteMany();
    const parList = await this.globalVarModule.insertMany(JSON.parse(data));
    return parList;
  }
  async findglobalVarBymodule(module: string): Promise<any | undefined> {
    const globalVar = await this.globalVarModule.findOne({ module: module });
    return globalVar;
  }
  async getallGVByTitle(filter: any): Promise<globalVar[] | undefined> {
    const globalVar = await this.globalVarModule.find({
      module: {
        $regex: `.*${filter?.module ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!globalVar) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return globalVar;
    }
  }

  async findAllglobalVar(): Promise<globalVar[] | undefined> {
    const globalVar = await this.globalVarModule.find();
    if (!globalVar) {
      throw new HttpException('No globalVar is Found ', HttpStatus.NOT_FOUND);
    } else {
      return globalVar;
    }
  }

  async DupglobalVar(instanceId: string): Promise<globalVar[] | undefined> {
    const globalVar = await this.globalVarModule.find({
      instanceId: '1',
    });
    if (!globalVar) {
      throw new HttpException('No globalVar is Found ', HttpStatus.NOT_FOUND);
    } else {
      const duplicatedDocs = globalVar.map((doc) => {
        const duplicatedDoc = doc.toObject();
        delete duplicatedDoc._id; // Remove the _id field to allow duplication

        // Apply new field values (e.g., status or other fields)
        return { ...duplicatedDoc, instanceId };
      });

      // Insert the duplicated documents into the collection
      const insertedDocs = await this.globalVarModule.insertMany(
        duplicatedDocs,
      );

      return insertedDocs;
    }
  }

  async deleteglobalVar(id: string): Promise<globalVar | undefined> {
    const globalVar = await this.globalVarModule.findOneAndDelete({ _id: id });
    if (!globalVar) {
      throw new HttpException('globalVar Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return globalVar;
    }
  }
}
