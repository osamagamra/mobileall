import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import { Model } from 'mongoose';
import { User } from 'src/user/user.schema';
import * as moment from 'moment';
import { chatClass, chatDocument } from './chats.schema';
import { message } from './dtos/chatsDTO';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { shouldRunChangeStreamWatchers } from '../common/runtime/run-modes';

@Injectable()
export class ChatsService {
  constructor(
    @InjectModel('Chats')
    private readonly ChatsModule: Model<chatDocument>,
    private readonly SocketGateway: SocketGateway,
  ) {}

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.ChatsModule.watch<chatDocument>([], {
      fullDocument: 'updateLookup', // get full document after action
    }).on('change', (e: any) => {
      // console.log(
      //   'action:',
      //   e,
      //   e.fullDocument.userId,
      //   e.fullDocument.chats[e.fullDocument.chats.length - 1].userId,
      // );
      // console.log('*******************************');
      if (['insert', 'update'].includes(e.operationType)) {
        if (e.operationType === 'update') {
          if (
            String(e.fullDocument?.userId) !==
              e.updateDescription?.updatedFields[
                Object.keys(e.updateDescription.updatedFields)[0]
              ].senderId &&
            !isNil(
              e.updateDescription?.updatedFields[
                Object.keys(e.updateDescription.updatedFields)[0]
              ].senderId,
            )
          )
            this.SocketGateway.sendFromServerToClient(
              {
                userId: String(e.fullDocument.userId),
                chat: e.updateDescription.updatedFields[
                  Object.keys(e.updateDescription.updatedFields)[0]
                ],
              },
              'chat',
            );
        } else if (
          !isNil(
            e.updateDescription?.updatedFields[
              Object.keys(e.updateDescription.updatedFields)[0]
            ].senderId,
          ) &&
          e.operationType === 'insert'
        ) {
          this.SocketGateway.sendFromServerToClient(
            {
              userId: String(e.fullDocument.userId),
              chat: e.fullDocument.chats[0].chat[0][
                Object.keys(e.fullDocument.chats[0].chat[0])[0]
              ],
            },
            'chat',
          );
        }
      }
    });
  }

  async updateMessage(userId: string, targetUser: string): Promise<any> {
    try {
      const chat = await this.ChatsModule.findOneAndUpdate(
        { userId: userId },
        {
          $set: { [`chats.$[t].unseenMsgs`]: '0' },
        },
        {
          arrayFilters: [{ 't.userId': targetUser }],
        },
      );

      if (chat) {
        return chat;
      } else {
        throw new HttpException('chat not found', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
  async addChatForUser(
    userId: string,
    body: { message: message; userId: string },
    updateUnseen?: boolean,
  ): Promise<chatClass | undefined> {
    try {
      const existingChats = await this.ChatsModule.findOne({
        userId: userId,
      });
      const existingsChat = await this.ChatsModule.findOne({
        userId: userId,
        'chats.userId': body.userId,
      });

      if (!existingChats) {
        if (updateUnseen) {
          const newchat = await this.ChatsModule.create({
            userId: userId,
            chats: [
              {
                userId: body.userId,
                unseenMsgs: '1',
                chat: [
                  {
                    ...body.message,
                    time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
                  },
                ],
              },
            ],
          });
          return newchat.save();
        } else {
          const newchat = await this.ChatsModule.create({
            userId: userId,
            chats: [
              {
                userId: body.userId,
                unseenMsgs: '0',
                chat: [
                  {
                    ...body.message,
                    time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
                  },
                ],
              },
            ],
          });
          return newchat.save();
        }
      } else if (!existingsChat) {
        let updatedCaht;
        if (updateUnseen) {
          updatedCaht = await this.ChatsModule.findOneAndUpdate(
            { userId: userId },
            {
              $push: {
                chats: {
                  userId: body.userId,
                  unseenMsgs: '1',
                  chat: [
                    {
                      ...body.message,
                      time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
                    },
                  ],
                },
              },
            },
            { new: true },
          );
        } else {
          updatedCaht = await this.ChatsModule.findOneAndUpdate(
            { userId: userId },
            {
              $push: {
                chats: {
                  userId: body.userId,
                  unseenMsgs: '0',
                  chat: [
                    {
                      ...body.message,
                      time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
                    },
                  ],
                },
              },
            },
            { new: true },
          );
        }
        return updatedCaht;
      }
      let chat;
      if (updateUnseen) {
        chat = await this.ChatsModule.findOneAndUpdate(
          { userId: userId, 'chats.userId': body.userId },
          {
            $set: { 'chats.$.unseenMsgs': '1' },
            $push: {
              [`chats.$.chat`]: {
                ...body.message,
                time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
              },
            },
          },
          { new: true },
        );
      } else {
        chat = await this.ChatsModule.findOneAndUpdate(
          { userId: userId, 'chats.userId': body.userId },
          {
            $push: {
              [`chats.$.chat`]: {
                ...body.message,
                time: moment().format('dddd, MMMM Do YYYY, h:mm:ss a'),
              },
            },
          },
          { new: true },
        );
      }

      return chat;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
  async addChat(
    userId: string,
    body: { message: message; userId: string },
  ): Promise<any> {
    const addChatForUser = await this.addChatForUser(userId, body, false);
    const addChatForUser2 = await this.addChatForUser(
      body.userId,
      {
        message: body.message,
        userId: userId,
      },
      true,
    );
    return { addChatForUser, addChatForUser2 };
  }

  async getAllChats(userId: string): Promise<any | undefined> {
    const chat = await this.ChatsModule.findOne({
      userId: userId,
    }).populate([
      {
        path: 'userId',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'chats.userId',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'chats.$.senderId',
        model: 'User',
        select: 'profileData',
      },
    ]);

    if (!chat) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return chat;
    }
  }
}
