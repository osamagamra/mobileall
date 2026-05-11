import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as _ from 'lodash';
import { forEach, isEmpty, isNil } from 'lodash';
import { Model, Types } from 'mongoose';
import { CooptTree, CooptTreeDocument } from './coopt-tree.schema';
import * as moment from 'moment';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class CooptTreeService {
  constructor(
    @InjectModel('CooptTree')
    private readonly CooptTree: Model<CooptTreeDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  async addChild(
    userId: string,
    parentId: string,
    type: 'offer' | 'profile' | 'offerProfile',
  ): Promise<any> {
    if (type === 'offer')
      await this.CooptTree.updateMany(
        { userId: parentId },
        {
          $push: {
            listOfChildIdOffer: userId,
          },
        },
        { new: true },
      );
    else if (type === 'profile')
      await this.CooptTree.updateMany(
        { userId: parentId },
        {
          $push: {
            listOfChildIdProfile: userId,
          },
        },
        { new: true },
      );
    else
      await this.CooptTree.updateMany(
        { userId: parentId },
        {
          $push: {
            listOfChildIdProfile: userId,
            listOfChildIdOffer: userId,
          },
        },
        { new: true },
      );
  }
  async addNoeud(
    body: {
      userId: string;
      parentId: string;
      type: 'offer' | 'profile' | 'offerProfile';
      offerId: string;
    },
    noPush?: boolean,
  ): Promise<any> {
    const { userId, parentId, type } = body;
    const noeud = await this.CooptTree.findOne({
      userId,
      parentId,
      type: type,
    });

    if (!noeud) {
      const newNoeud = await this.CooptTree.create({
        ...body,
        type: body.type,
        offerId: body.offerId,
        listOfChildIdOffer: [],
        listOfChildIdProfile: [],
        isRoot: isEmpty(parentId) || isNil(parentId),
      });
      await newNoeud.save();
      if (!noPush) {
        await this.addChild(userId, parentId, type);
      }
      const notifMember = {
        avatarIcon: 'Activity',
        color: '',
        avatarContent: '',
        type: 'Coop-tree',
        link: '',
        img: '',
        title: 'New User added to Your Tree',
        subtitle: 'New User Confirmed to Member',
      };
      await this.notificationService.addNotif(parentId, notifMember);

      return noeud;
    } else {
      throw new HttpException('Noeud already exist', HttpStatus.BAD_REQUEST);
    }
  }

  async getTree(
    type: 'offer' | 'profile',
    userId: string,
  ): Promise<CooptTree[] | undefined> {
    const racine = await this.CooptTree.findOne({
      userId: userId,
    }).populate([
      {
        path: 'userId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
          'useTJM',
        ],
      },
      {
        path: 'parentId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
          'useTJM',
        ],
      },
      {
        path: 'offerId',
        model: 'Offer',
        select: ['title', 'description', 'type', 'company'],
        populate: [
          { path: 'company', model: 'Company', select: 'name' },
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
        ],
      },
    ]);

    if (!racine) {
      return [];
    }
    const CooptTree = await this.CooptTree.find({
      type: { $in: [String(type), 'offerProfile'] },
    }).populate([
      {
        path: 'userId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
          'useTJM',
        ],
      },
      {
        path: 'parentId',
        select: [
          'profileData.header',
          'profileData.userAbout',
          'profileData.TJM',
          'profileData.role',
          'useTJM',
        ],
      },
      {
        path: 'offerId',
        model: 'Offer',
        select: ['title', 'description', 'type', 'company'],
        populate: [
          { path: 'company', model: 'Company', select: 'name' },
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
        ],
      },
    ]);
    let res = [];
    if (type === 'offer') {
      res = CooptTree.map((coopt) => ({
        _id: coopt._id,
        userId: coopt.userId,
        parentId: coopt.parentId,
        listOfChildId: coopt.listOfChildIdOffer,
        isRoot: coopt.isRoot,
        type: coopt.type,
        offerId: coopt.offerId,
      }));

      // const arrayOfPromise = [];
      // res.forEach((el) => {
      //   el.listOfChildId.forEach((child) => {
      //     if (!res.find((el) => el.userId._id === child))
      //       arrayOfPromise.push(this.CooptTree.findOne({ userId: child }));
      //   });
      // });
      // await Promise.all(arrayOfPromise).then((promiseRes) => {
      //   const newRes = promiseRes.map((element) => ({
      //     _id: element._id,
      //     userId: element.userId,
      //     parentId: element.parentId,
      //     listOfChildId: element.listOfChildIdOffer,
      //     isRoot: element.isRoot,
      //     type: element.type,
      //     offerId: element.offerId,
      //   }));
      //   res = res.concat(newRes);
      // });
    } else
      res = CooptTree.map((coopt) => ({
        _id: coopt._id,
        userId: coopt.userId,
        parentId: coopt.parentId,
        listOfChildId: coopt.listOfChildIdProfile,
        isRoot: coopt.isRoot,
        type: coopt.type,
        offerId: coopt.offerId,
      }));
    if (!res.find((n) => String(n.userId?._id) === userId)) {
      if (type === 'offer')
        res.push({
          _id: racine._id,
          userId: racine.userId,
          parentId: racine.parentId,
          listOfChildId: racine.listOfChildIdOffer,
          isRoot: racine.isRoot,
          type: racine.type,
          offerId: racine.offerId,
        });
      else
        res.push({
          _id: racine._id,
          userId: racine.userId,
          parentId: racine.parentId,
          listOfChildId: racine.listOfChildIdProfile,
          isRoot: racine.isRoot,
          type: racine.type,
          offerId: racine.offerId,
        });
    }
    if (!res) {
      throw new HttpException('No CooptTree is Found ', HttpStatus.NOT_FOUND);
    } else {
      return res;
    }
  }
  async removeNoeud(userId: string): Promise<CooptTree | undefined> {
    const noeud = await this.CooptTree.findOne({ userId });

    /* offer */

    const parentNoeud = await this.CooptTree.findOne({
      userId: noeud.parentId,
    });
    const listOfChildsOffer = noeud.listOfChildIdOffer;

    const arrayOfPromiseOffer = [];
    listOfChildsOffer?.forEach(async (child) => {
      arrayOfPromiseOffer.push(
        this.CooptTree.findOneAndUpdate(
          { userId: child },
          { $set: { parentId: noeud.parentId } },
        ),
      );
    });
    await Promise.all(arrayOfPromiseOffer);

    await this.CooptTree.findOneAndUpdate(
      { _id: parentNoeud._id },
      { $pull: { listOfChildIdOffer: new Types.ObjectId(userId) } },
      { new: true },
    );

    /* Profile */

    const listOfChildsPRofile = noeud.listOfChildIdProfile;

    const arrayOfPromise = [];
    listOfChildsPRofile?.forEach(async (child) => {
      arrayOfPromise.push(
        this.CooptTree.findOneAndUpdate(
          { userId: child },
          { $set: { parentId: noeud.parentId } },
        ),
      );
    });
    await Promise.all(arrayOfPromise);

    await this.CooptTree.findOneAndUpdate(
      { _id: parentNoeud._id },
      { $pull: { listOfChildIdProfile: new Types.ObjectId(userId) } },
      { new: true },
    );

    const CooptTree = await this.CooptTree.findOneAndDelete({
      userId,
    });
    if (!CooptTree) {
      throw new HttpException('CooptTree Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return CooptTree;
    }
  }

  async removeNoeudAppliaction(userId: string): Promise<CooptTree | undefined> {
    //delelete listOffer Oldparent
    //add in listOffer Newparent
    const noeud = await this.CooptTree.findOne({ userId });

    const parentNoeud = await this.CooptTree.findOne({
      userId: noeud.parentId,
    });

    const array = [];
    let exist = false;
    parentNoeud.listOfChildIdOffer.forEach((el: any) => {
      if (!exist && el.equals(new Types.ObjectId(userId))) {
        array.push(el);
        exist = true;
      } else if (!el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      }
    });

    await this.CooptTree.updateOne(
      { _id: parentNoeud._id },
      { listOfChildIdOffer: array },
    );

    const CooptEngine = await this.CooptTree.findOneAndDelete({
      userId,
      type: 'offer',
    });

    if (!CooptEngine) {
      throw new HttpException('CooptEngine Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return CooptEngine;
    }
  }

  async UpdateParentNoeudAppliaction(
    userId: string,
    newParentId: string,
  ): Promise<CooptTree | undefined> {
    const noeud = await this.CooptTree.findOne({ userId, type: 'offer' });

    const parentNoeud = await this.CooptTree.findOne({
      userId: noeud.parentId,
    });

    const updateParent = await this.CooptTree.findOneAndUpdate(
      { userId, type: 'offer' },
      {
        parentId: newParentId,
      },
    );

    await this.CooptTree.findOneAndUpdate(
      { userId: newParentId },
      { $push: { listOfChildIdOffer: new Types.ObjectId(userId) } },
      { new: true },
    );

    const array = [];
    let exist = false;
    parentNoeud.listOfChildIdOffer.forEach((el: any) => {
      if (exist && el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      } else if (!exist && el.equals(new Types.ObjectId(userId))) {
        //array.push(el);
        exist = true;
      } else if (!el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      }
    });

    await this.CooptTree.updateOne(
      { _id: parentNoeud._id },
      { listOfChildIdOffer: array },
    );

    // const CooptEngine = await this.CooptEngine.findOneAndDelete({
    //   userId,
    //   type: 'offer',
    // });

    if (!updateParent) {
      throw new HttpException('CooptEngine Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return updateParent;
    }
  }

  async switchNoeud(
    userId: string,
    newParentId: string,
    adminId: string,
    offerId: string,
    type: 'offer' | 'profile' | 'offerProfile' | 'portage',
  ): Promise<any | undefined> {
    // case profile
    if (type === 'profile' || type === 'portage') {
      const noeudAdmin = await this.CooptTree.findOne({ userId: adminId });
      const noeud = await this.CooptTree.findOne({ userId: userId });
      const noeudnewParentId = await this.CooptTree.findOne({
        userId: newParentId,
      });
      if (!noeudAdmin || !noeud || !noeudnewParentId) {
        throw new HttpException('noeud Not Found ', HttpStatus.NOT_FOUND);
      } else {
        // remove childId from admin childs
        await this.CooptTree.findOneAndUpdate(
          { _id: noeudAdmin._id },
          { $pull: { listOfChildIdProfile: new Types.ObjectId(userId) } },
        );

        // add userId to new parentId childLists
        await this.CooptTree.findOneAndUpdate(
          { _id: noeudnewParentId._id },
          { $push: { listOfChildIdProfile: new Types.ObjectId(userId) } },
        );

        // update userID parentId
        await this.CooptTree.findOneAndUpdate(
          { _id: noeud._id },
          {
            $set: {
              parentId: new Types.ObjectId(newParentId),
              offerId: offerId,
            },
          },
        );

        return { message: 'success' };
      }
    } // case offer
    else if (type === 'offer') {
      await this.CooptTree.deleteMany({ userId: userId, type: 'offer' });

      await this.addNoeud({
        userId: userId,
        parentId: newParentId,
        type: 'offer',
        offerId: offerId,
      });
      return { message: 'success' };
    } // case offerProfile
    else if (type === 'offerProfile') {
      // remove childId from admin childs
      await this.CooptTree.findOneAndUpdate(
        { userId: adminId },
        { $pull: { listOfChildIdProfile: new Types.ObjectId(userId) } },
      );
      // add userId to new parentId childLists
      await this.CooptTree.findOneAndUpdate(
        { userId: newParentId },
        {
          $push: {
            listOfChildIdProfile: new Types.ObjectId(userId),
            listOfChildIdOffer: new Types.ObjectId(userId),
          },
        },
      );
      // update userID
      await this.CooptTree.findOneAndUpdate(
        { userId: userId },
        {
          $set: {
            parentId: new Types.ObjectId(newParentId),
            offerId: offerId,
            type: 'offerProfile',
          },
        },
      );

      return { message: 'success' };
    }
  }
  async switchNoeudwithParent(
    userId: string,
    newParentId: string,
    oldParent: string,
    offerId: string,
    type: 'offer' | 'profile' | 'offerProfile' | 'portage',
  ): Promise<any | undefined> {
    const noeudOldParent = await this.CooptTree.findOne({ userId: oldParent });
    const noeud = await this.CooptTree.findOne({
      userId: userId,
      type: type === 'portage' ? 'profile' : type,
    });
    const noeudnewParentId = await this.CooptTree.findOne({
      userId: newParentId,
    });
    // case profile
    if (type === 'profile' || type === 'portage') {
      if (!noeudOldParent || !noeud || !noeudnewParentId) {
        throw new HttpException('noeud Not Found ', HttpStatus.NOT_FOUND);
      } else {
        // remove childId from admin childs
        await this.CooptTree.findOneAndUpdate(
          { _id: noeudOldParent._id },
          { $pull: { listOfChildIdProfile: new Types.ObjectId(userId) } },
        );

        // add userId to new parentId childLists
        await this.CooptTree.findOneAndUpdate(
          { _id: noeudnewParentId._id },
          { $push: { listOfChildIdProfile: new Types.ObjectId(userId) } },
        );

        // update userID parentId
        if (!(isEmpty(noeud) || isNil(noeud))) {
          await this.CooptTree.findOneAndUpdate(
            { _id: noeud._id },
            {
              $set: {
                parentId: new Types.ObjectId(newParentId),
                offerId: offerId,
              },
            },
          );
        } else {
          await this.addNoeud(
            {
              userId: userId,
              parentId: newParentId,
              type: 'profile',
              offerId: offerId,
            },
            true,
          );
        }

        return { message: 'success' };
      }
    } // case offer
    else if (type === 'offer') {
      // remove childId from admin childs
      await this.CooptTree.findOneAndUpdate(
        { _id: noeudOldParent._id },
        { $pull: { listOfChildIdOffer: new Types.ObjectId(userId) } },
      );

      // add userId to new parentId childLists
      await this.CooptTree.findOneAndUpdate(
        { _id: noeudnewParentId._id },
        { $push: { listOfChildIdOffer: new Types.ObjectId(userId) } },
      );

      // update userID parentId
      if (!(isEmpty(noeud) || isNil(noeud))) {
        await this.CooptTree.findOneAndUpdate(
          { _id: noeud._id },
          {
            $set: {
              parentId: new Types.ObjectId(newParentId),
              offerId: offerId,
            },
          },
        );
      } else {
        await this.addNoeud(
          {
            userId: userId,
            parentId: newParentId,
            type: 'offer',
            offerId: offerId,
          },
          true,
        );
      }

      return { message: 'success' };
    } // case offerProfile
    else if (type === 'offerProfile') {
      // remove childId from admin childs
      await this.CooptTree.updateMany(
        { userId: oldParent },
        {
          $pull: {
            listOfChildIdProfile: new Types.ObjectId(userId),
            listOfChildIdOffer: new Types.ObjectId(userId),
          },
        },
      );
      // add userId to new parentId childLists
      await this.CooptTree.findOneAndUpdate(
        { userId: newParentId },
        {
          $push: {
            listOfChildIdProfile: new Types.ObjectId(userId),
            listOfChildIdOffer: new Types.ObjectId(userId),
          },
        },
      );

      // update userID
      await this.CooptTree.findOneAndUpdate(
        { userId: userId },
        {
          $set: {
            parentId: new Types.ObjectId(newParentId),
            offerId: offerId,
            type: 'offerProfile',
          },
        },
      );

      // clean others
      await this.CooptTree.deleteMany({
        userId: userId,
        type: { $ne: 'offerProfile' },
      });

      return { message: 'success' };
    }
  }
}
