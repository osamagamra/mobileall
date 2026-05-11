import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import { Model } from 'mongoose';
import { postesCommentsService } from 'src/PosteComments/postesCommentsservice';
import { postes, postesDocument } from './postes.schema';
import { postesDTO, comment } from './dtos/postesDTO';
import { NotificationService } from '../notification/notification.service';
import { UserService } from '../user/user.service';

@Injectable()
export class postesService {
  constructor(
    @InjectModel('postes')
    private readonly postesModule: Model<postesDocument>,
    private readonly CommentsService: postesCommentsService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
  ) {}

  async addpostess(postesDTO: postesDTO): Promise<any> {
    try {
      const newpostes = await this.postesModule.create(postesDTO);
      newpostes.save();

      const notif = {
        avatarIcon: 'BookOpen',
        color: 'light-info',
        avatarContent: '',
        type: 'postes',
        img: '',
        title: 'New postes',
        subtitle: 'New postes ' + postesDTO.title,
        link: '/pages/postes/' + newpostes._id,
      };

      // Envoi à tous les utilisateurs en arrière-plan
      this.userService.findUsers().then((users: any[]) => {
        if (Array.isArray(users)) {
          Promise.all(
            users.map((u: any) =>
              this.notificationService.addNotif(u._id.toString(), notif),
            ),
          ).catch(() => {});
        }
      }).catch(() => {});

      return newpostes;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async addComment(id: string, comment: comment): Promise<any> {
    const postes = await this.postesModule.findById(id);

    if (postes) {
      try {
        const newComment = await this.CommentsService.addComment(comment);
        const updateComments = postes?.comments ?? [];
        updateComments.push(newComment._id);
        const newpostes = await this.postesModule.findByIdAndUpdate(id, {
          comments: updateComments,
        });

        return newpostes;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('postes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async replyComment(id: string, comment: comment): Promise<any> {
    const com = await this.CommentsService.addComment(comment);

    if (postes) {
      try {
        const newComment = await this.CommentsService.updateCommentListReplay(
          id,
          com._id,
        );

        return newComment;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('postes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async deleteComment(id: string, commentId: string): Promise<any> {
    const postes = await this.postesModule.findById(id);

    if (postes) {
      const newComment = await this.CommentsService.deleteComment(commentId);
      const updateComments =
        postes?.comments.filter((com: any) => com !== commentId) ?? [];

      const newpostes = await this.postesModule.findByIdAndUpdate(id, {
        comments: updateComments,
      });

      return newpostes;
    } else {
      throw new HttpException('postes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updatepostess(id: string, postesDTO: postesDTO): Promise<any> {
    const postes = await this.postesModule.findById(id);

    if (postes) {
      try {
        await this.postesModule.findByIdAndUpdate(postes._id, {
          imgUrl: postesDTO.imgUrl || postes.imgUrl,
          title: postesDTO.title || postes.title,
          tags: postesDTO.tags || postes.tags,
          desc: postesDTO.desc || postes.desc,
          favorite: postesDTO.favorite || postes.favorite,
          status: !isNil(postesDTO.status) ? postesDTO.status : postes.status,
        });

        return postes;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('postes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateFavorite(id: string, favorite: string[]): Promise<any> {
    if (postes) {
      try {
        await this.postesModule.findByIdAndUpdate(id, {
          favorite: favorite,
        });

        return postes;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('postes Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async findpostes(title: string): Promise<postes | undefined> {
    const postes = await this.postesModule.findOne({ title: title });

    if (!postes) {
      throw new HttpException('postes Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return postes;
    }
  }

  async findpostesById(id: string): Promise<postes | undefined> {
    const postes = await this.postesModule.findById(id).populate([
      {
        path: 'comments',
        model: 'postesComments',
        populate: [
          { path: 'userId', model: 'User', select: 'profileData.header' },
          {
            path: 'listReply',
            model: 'postesComments',
            populate: [
              { path: 'userId', model: 'User', select: 'profileData.header' },
              { path: 'listReply', model: 'postesComments' },
            ],
          },
        ],
      },
      {
        path: 'userId',
        model: 'User',
        select: 'profileData.header',
      },
    ]);

    if (!postes) {
      throw new HttpException('postes Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return postes;
    }
  }

  async findAllpostes(): Promise<postes[] | undefined> {
    const postes = await this.postesModule.find().populate([
      {
        path: 'comments',
        model: 'postesComments',
        populate: [
          { path: 'userId', model: 'User', select: 'profileData.header' },
          {
            path: 'listReply',
            model: 'postesComments',
            populate: [
              { path: 'userId', model: 'User', select: 'profileData.header' },
              { path: 'listReply', model: 'postesComments' },
            ],
          },
        ],
      },
      {
        path: 'userId',
        model: 'User',
        select: 'profileData.header',
      },
    ]);
    if (!postes) {
      throw new HttpException('No postes is Found ', HttpStatus.NOT_FOUND);
    } else {
      return postes;
    }
  }

  async findAllpostesValid(): Promise<postes[] | undefined> {
    const postes = await this.postesModule.find({ status: true });
    if (!postes) {
      throw new HttpException('No postes is Found ', HttpStatus.NOT_FOUND);
    } else {
      return postes;
    }
  }

  async deletepostes(id: string): Promise<postes | undefined> {
    const postes = await this.postesModule.findOneAndDelete({ _id: id });
    if (!postes) {
      throw new HttpException('postes Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return postes;
    }
  }
}
