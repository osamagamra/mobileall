import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import {
  postesComments,
  postesCommentsDocument,
} from './postesComments.schema';

import * as moment from 'moment';
import { comment } from 'src/postes/dtos/postesDTO';

@Injectable()
export class postesCommentsService {
  constructor(
    @InjectModel('postesComments')
    private readonly CommentModule: Model<postesCommentsDocument>,
  ) {}

  async addComment(comment: comment): Promise<any> {
    try {
      const newRole = await this.CommentModule.create({
        ...comment,
        date: moment().format('MMMM Do, YYYY, hh:mm a'),
      });
      newRole.save();

      return newRole;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateComment(id: string, comment: comment): Promise<any> {
    try {
      const postesComments = await this.CommentModule.findById(id);

      if (postesComments) {
        await this.CommentModule.findByIdAndUpdate(postesComments._id, {
          comment: comment.comment || postesComments.comment,
          date: moment().format('MMMM Do, YYYY, hh:mm a'),
          listReply: comment.listReply || postesComments.listReply,
          userId: comment.userId || postesComments.userId,
        });

        return postesComments;
      } else {
        throw new HttpException(
          'postesComments Not exist',
          HttpStatus.NOT_FOUND,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateCommentListReplay(id: string, idreplay: string): Promise<any> {
    try {
      const postesComments = await this.CommentModule.findById(id);

      if (postesComments) {
        await this.CommentModule.findByIdAndUpdate(postesComments._id, {
          listReply: [...postesComments.listReply, idreplay],
        });

        return postesComments;
      } else {
        throw new HttpException(
          'postesComments Not exist',
          HttpStatus.NOT_FOUND,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async deleteComment(id: string): Promise<any> {
    const postesComments = await this.CommentModule.findOneAndDelete({
      _id: id,
    });
    if (!postesComments) {
      throw new HttpException('postesComments Not Found', HttpStatus.NOT_FOUND);
    } else {
      return postesComments;
    }
  }

  async findComment(): Promise<postesComments[] | undefined> {
    const postesComments = await this.CommentModule.find();
    {
    }
    if (!postesComments) {
      throw new HttpException(
        'No postesComments is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return postesComments;
    }
  }
}
