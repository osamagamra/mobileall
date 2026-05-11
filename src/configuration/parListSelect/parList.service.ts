import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import { Model } from 'mongoose';
import { Comments } from 'src/comments/comments.schema';
import { CommentsService } from 'src/comments/comments.service';
import { User } from 'src/user/user.schema';
import { parList, parListDocument } from './parList.schema';
import { parListDTO } from './dtos/parListDTO';

@Injectable()
export class ParListService {
  constructor(
    @InjectModel('ParList')
    private readonly parListModule: Model<parListDocument>,
  ) {}

  async addparList(parListDTO: parListDTO): Promise<any> {
    const parList = await this.parListModule.findOne({
      parcode: parListDTO.parcode,
      parvalue: parListDTO.parvalue,
    });

    if (!parList) {
      try {
        const newParList = await this.parListModule.create(parListDTO);
        return newParList.save();
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('ParList already exist', HttpStatus.BAD_REQUEST);
    }
  }

  async updateparLists(id: string, parListDTO: parListDTO): Promise<any> {
    const parList = await this.parListModule.findById(id);

    if (parList) {
      try {
        await this.parListModule.findByIdAndUpdate(parList._id, {
          parvalue: parListDTO.parvalue || parList.parvalue,
          parvaluelabel: parListDTO.parvaluelabel || parList.parvaluelabel,
          parent: isNil(parListDTO.parent) ? parList.parent : parListDTO.parent,
          parcode: parListDTO.parcode || parList.parcode,
        });

        return parList;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('ParList Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async findParListByParcode(parcode: string): Promise<parList[] | undefined> {
    const parList = await this.parListModule.find({ parcode: parcode });

    if (!parList) {
      throw new HttpException('ParList Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return parList;
    }
  }

  async findAllParList(): Promise<parList[] | undefined> {
    const parList = await this.parListModule.find();
    if (!parList) {
      throw new HttpException('No ParList is Found ', HttpStatus.NOT_FOUND);
    } else {
      return parList;
    }
  }

  async DupParList(instanceId: string): Promise<parList[] | undefined> {
    const parList = await this.parListModule.find({
      instanceId: '1',
    });
    if (!parList) {
      throw new HttpException('No ParList is Found ', HttpStatus.NOT_FOUND);
    } else {
      const duplicatedDocs = parList.map((doc) => {
        const duplicatedDoc = doc.toObject();
        delete duplicatedDoc._id; // Remove the _id field to allow duplication

        // Apply new field values (e.g., status or other fields)
        return { ...duplicatedDoc, instanceId };
      });

      // Insert the duplicated documents into the collection
      const insertedDocs = await this.parListModule.insertMany(duplicatedDocs);

      return insertedDocs;
    }
  }

  async deleteParList(id: string): Promise<parList | undefined> {
    const parList = await this.parListModule.findOneAndDelete({ _id: id });
    if (!parList) {
      throw new HttpException('ParList Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return parList;
    }
  }
  async findParlistByCriteria(filter: any): Promise<any | undefined> {
    const parList = await this.parListModule.find({
      parcode: {
        $regex: `.*${filter?.parcode ?? ''}.*`,
        $options: 'i',
      },
      parvalue: {
        $regex: `.*${filter?.parvalue ?? ''}.*`,
        $options: 'i',
      },
      parvaluelabel: {
        $regex: `.*${filter?.parvaluelabel ?? ''}.*`,
        $options: 'i',
      },
      parent: {
        $regex: `.*${filter?.parent ?? ''}.*`,
        $options: 'i',
      },
    });
    if (!parList) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return parList;
    }
  }

  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.parListModule.deleteMany();
    const parList = await this.parListModule.insertMany(JSON.parse(data));
    return parList;
  }
}
