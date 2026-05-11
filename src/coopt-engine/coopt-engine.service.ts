import {
  HttpException,
  HttpStatus,
  Injectable,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as _ from 'lodash';
import { forEach, isEmpty, isNaN, isNil } from 'lodash';
import { Model, Types } from 'mongoose';
import { CooptEngineSettingsService } from 'src/coopt-engine-settings/coopt-engine-settings.service';
import { Step } from 'src/coopt-engine-settings/dtos/coopt-engine-settings.DTO';
import { CooptationService } from '../cooptation/cooptation.service';
import { CRAService } from 'src/CRA/cra.service';
import { CooptEngine, CooptEngineDocument } from './coopt-engine.schema';
import { NoeudDTO } from './dtos/coopt-engine.DTO';
import { UserService } from 'src/user/user.service';
import * as moment from 'moment';
import { NotificationService } from '../notification/notification.service';
import { EndOfOfferProcessService } from 'src/endOfOfferProcess/endOfOfferProcess.service';
import { CagnotteService } from 'src/cagnotte/cagnotte.service';

@Injectable()
export class CooptEngineService {
  constructor(
    @InjectModel('CooptEngine')
    private readonly CooptEngine: Model<CooptEngineDocument>,
    private readonly cooptationService: CooptationService,
    @Inject(forwardRef(() => CagnotteService))
    private readonly cagnotteService: CagnotteService,
    @Inject(forwardRef(() => EndOfOfferProcessService))
    private readonly endOfOfferProcessService: EndOfOfferProcessService,
    private readonly cRAService: CRAService,
    private readonly cooptEngineSettingsService: CooptEngineSettingsService,
    private readonly userService: UserService,
    private readonly notificationService: NotificationService,
  ) {}

  async updateOneShotUser(
    user: string,
    typeAllowed: string,
  ): Promise<any | undefined> {
    try {
      await this.CooptEngine.findOneAndUpdate(
        {
          userId: new Types.ObjectId(user),
          type: typeAllowed,
          month: 'NONE',
        },
        {
          $set: {
            oneShotCheck: true,
            month: String(moment().format('YYYY-MM')),
          },
        },
      );
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
  async getNoeudByUserId(userId: string): Promise<any | undefined> {
    const user = await this.CooptEngine.find({
      userId: new Types.ObjectId(userId),
    });
    return user;
  }
  async addChild(userId: string, parentId: string): Promise<any> {
    await this.CooptEngine.findOneAndUpdate(
      { userId: parentId },
      {
        $push: {
          listOfChildId: userId,
        },
      },
      { new: true },
    );
  }
  async addNoeud(
    body: {
      userId: string;
      parentId: string;
      type: string;
      offerId: string;
    },
    noPush?: boolean,
  ): Promise<any> {
    const { userId, parentId } = body;
    const noeud = await this.CooptEngine.findOne({
      userId,
      parentId,
      type: body.type,
    });

    if (!noeud) {
      try {
        const newNoeud = await this.CooptEngine.create({
          ...body,
          type: body.type,
          offerId: body.offerId,
          listOfChildId: [],
          isRoot: isEmpty(parentId) || isNil(parentId),
        });
        await newNoeud.save();

        if (!noPush) {
          await this.addChild(userId, parentId);
        }
        const notifMember = {
          avatarIcon: 'Activity',
          color: '',
          avatarContent: '',
          type: 'Coop-Engine',
          link: '',
          img: '',
          title: 'New User added to Your Tree',
          subtitle: 'New User Confirmed to Member',
        };
        await this.notificationService.addNotif(parentId, notifMember);

        return noeud;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('User already exist', HttpStatus.BAD_REQUEST);
    }
  }

  calculateCoopt = async (
    userId: string,
    maxLevel: number,
    percentage: string,
    listOfChildId: any,
    mode: 'AUTO' | 'MANUAL' | 'ONESHOT',
    manualSteps: Step[],
    amount: number,
    callFromInside: boolean,
    typeAllowed: 'offer' | 'profile' | 'all',
  ) => {
    let gain = 0;
    let percentageToCal = Number(percentage);
    let listOfChildIdRec = listOfChildId;
    let oldParent = [];
    const res = [];
    let level = 1;
    if (callFromInside) {
      while (true && !isEmpty(listOfChildIdRec) && !isNil(listOfChildIdRec)) {
        if (level === 1) {
          const arrayOfPromise = [];
          listOfChildIdRec?.forEach(async (child) => {
            arrayOfPromise.push(
              this.cooptationService.findCooptationByCooptedId(child),
            );
          });
          await Promise.all(arrayOfPromise).then((list) => {
            res.push({ level, list, listOfChildId: listOfChildIdRec });
          });
        }
        const arrayOfPromiseChilds = [];
        listOfChildIdRec?.forEach(async (child) => {
          arrayOfPromiseChilds.push(
            this.CooptEngine.findOne({ userId: child }),
          );
        });
        oldParent = listOfChildIdRec;
        listOfChildIdRec = [];
        await Promise.all(arrayOfPromiseChilds).then(
          async (listOfChildIdNoeud) => {
            listOfChildIdNoeud.forEach((noeud) => {
              listOfChildIdRec = listOfChildIdRec.concat(noeud.listOfChildId);
            });

            level += 1;
          },
        );

        const arrayOfPromiseChildsNoeud = [];
        listOfChildIdRec?.forEach(async (child) => {
          arrayOfPromiseChildsNoeud.push(
            this.CooptEngine.findOne({ userId: child, type: typeAllowed }),
          );
        });
        await Promise.all(arrayOfPromiseChildsNoeud).then(
          async (listOfChildIdNoeud) => {
            if (!isEmpty(oldParent)) {
              const listOfChildWithChildren = [];
              oldParent.forEach((parent) => {
                listOfChildIdNoeud.forEach((child) => {
                  if (child?.parentId?.equals(parent)) {
                    listOfChildWithChildren.push(child);
                  }
                });
              });

              //in case of double child one from cooptation and one from offfer
              const resultfinal = [];

              const obj = _.groupBy(listOfChildWithChildren, 'userId');
              Object.keys(obj).forEach((key) => {
                const listUser = obj[key];
                if (listUser.length > 1) {
                  const ctype = listUser[0].type;
                  resultfinal.push(listUser[0]);
                  listUser.slice(1, listUser.length).forEach((noeud) => {
                    const obj = noeud;
                    Object.assign(obj, {
                      type: ctype === 'offer' ? 'profile' : 'offer',
                    });
                    resultfinal.push(obj);
                  });
                } else {
                  resultfinal.push(listUser[0]);
                }
              });

              listOfChildIdRec =
                typeAllowed === 'all'
                  ? resultfinal.map((noeud) => noeud.userId)
                  : resultfinal
                      .filter((noeud) => noeud.type === typeAllowed)
                      .map((noeud) => noeud.userId);
            }
          },
        );

        if (level > 1) {
          const arrayOfPromise = [];
          listOfChildIdRec?.forEach(async (child) => {
            arrayOfPromise.push(
              this.cooptationService.findCooptationByCooptedId(child),
            );
          });
          await Promise.all(arrayOfPromise).then((list) => {
            res.push({ level, list, listOfChildId: listOfChildIdRec });
          });
        }

        if (level >= maxLevel) {
          break;
        }
      }

      const finalRes = [];
      res.forEach((obj) => {
        const list = [];
        obj.listOfChildId.forEach((child) => {
          const coopt = obj.list.find((coopt) => {
            return coopt?.candidat?._id.equals(child);
          });

          list.push({ user: child, cooptation: coopt });
        });
        finalRes.push({ level: obj.level, list });
      });
      if (mode === 'AUTO') {
        finalRes
          .filter((el) => el.level <= maxLevel)
          .forEach((obj) => {
            obj.list.forEach((el) => {
              const useTJM = new Types.ObjectId(userId).equals(
                el?.cooptation?.offer?.create_by?._id,
              )
                ? true
                : el?.cooptation?.candidat?.useTJM;
              const apportAmount = el?.cooptation?.apportAmount;
              if (
                !isNil(el?.cooptation?.candidat?.profileData?.TJM) &&
                useTJM
              ) {
                if (
                  !isNil(apportAmount) &&
                  !isEmpty(apportAmount) &&
                  !isNaN(Number(apportAmount)) &&
                  Number(apportAmount) >= 0
                ) {
                  gain += Number(apportAmount);
                } else {
                  const TJM = el?.cooptation?.candidat?.profileData?.TJM;
                  gain += (Number(percentageToCal) / 100) * Number(TJM);
                }
              }
            });
            percentageToCal /= 2;
          });
      } else if (mode === 'MANUAL') {
        finalRes
          .filter((el) => el.level <= maxLevel)
          .forEach((obj) => {
            const percentage = manualSteps.find(
              (step) => Number(step.level) === Number(obj.level),
            )?.percentage;
            obj.list.forEach((el) => {
              const useTJM = new Types.ObjectId(userId).equals(
                el?.cooptation?.offer?.create_by?._id,
              )
                ? true
                : el?.cooptation?.candidat?.useTJM;
              const apportAmount = el?.cooptation?.apportAmount;
              if (
                !isNil(el?.cooptation?.candidat?.profileData?.TJM) &&
                useTJM
              ) {
                if (
                  !isNil(apportAmount) &&
                  !isEmpty(apportAmount) &&
                  !isNaN(Number(apportAmount)) &&
                  Number(apportAmount) >= 0
                ) {
                  gain += Number(apportAmount);
                } else {
                  const TJM = el.cooptation?.candidat?.profileData?.TJM;
                  gain += (Number(percentage) / 100) * Number(TJM);
                }
              }
            });
          });
      } else {
        // apport amount will not be included in case of oneshot
        gain = listOfChildId.length * amount;
      }

      return gain;
    } else {
      const arrayOfPromiseNoeud = [];
      let listOfChildWithChildren = [];
      let totalGainAmount = 0;
      listOfChildIdRec.forEach((child) => {
        if (typeAllowed === 'all') {
          arrayOfPromiseNoeud.push(
            this.CooptEngine.findOne({ userId: child, parentId: userId }),
          );
        } else {
          arrayOfPromiseNoeud.push(
            this.CooptEngine.findOne({
              userId: child,
              type: typeAllowed,
              parentId: userId,
            }),
          );
        }
      });

      await Promise.all(arrayOfPromiseNoeud).then((listOfChildIdNoeud) => {
        listOfChildWithChildren = _.compact(listOfChildIdNoeud);
      });

      //in case of double child one from cooptation and one from offfer
      const resultfinal = [];

      const obj = _.groupBy(listOfChildWithChildren, 'userId');
      Object.keys(obj).forEach((key) => {
        const listUser = obj[key];
        if (listUser.length > 1) {
          const ctype = listUser[0].type;
          resultfinal.push(listUser[0]);
          listUser.slice(1, listUser.length).forEach((noeud) => {
            const obj = noeud;
            Object.assign(obj, {
              type: ctype === 'offer' ? 'profile' : 'offer',
            });
            resultfinal.push(obj);
          });
        } else {
          resultfinal.push(listUser[0]);
        }
      });

      listOfChildIdRec =
        typeAllowed === 'all'
          ? listOfChildId
          : resultfinal
              .filter((noeud) => noeud.type === typeAllowed)
              .map((noeud) => noeud.userId);

      const arrayOfCooptChild = [];
      listOfChildIdRec?.forEach(async (child) => {
        arrayOfCooptChild.push(
          this.cooptationService.findCooptationByCooptedId(child),
        );
      });

      await Promise.all(arrayOfCooptChild).then((list) => {
        listOfChildWithChildren = [];

        const uniquelist = _.uniq(listOfChildIdRec);
        const targetedID = [];
        uniquelist.forEach((childId: any) => {
          const coopt = list.find((coopt) => {
            return coopt?.candidat?._id.equals(childId);
          });

          const obj = _.groupBy(resultfinal, 'userId');

          if (
            obj[childId].length > 1 &&
            !targetedID.find((id) => id.equals(childId))
          ) {
            listOfChildWithChildren.push({ childId, coopt, type: 'offer' });
            listOfChildWithChildren.push({ childId, coopt, type: 'profile' });
            targetedID.push(childId);
          } else if (!targetedID.find((id) => id.equals(childId))) {
            listOfChildWithChildren.push({
              childId,
              coopt,
              type: obj[childId][0].type,
            });
          }
        });
      });

      if (typeAllowed !== 'all') {
        listOfChildWithChildren = listOfChildWithChildren.filter(
          (noeud) => noeud.type === typeAllowed,
        );
      }
      const totalGainAmountPromise = [];
      listOfChildWithChildren.forEach((child) => {
        const primeProfile = child.coopt?.primeProfile;
        const primeOffer = child.coopt?.primeOffer;
        if (
          ['default', 'one shot'].includes(primeOffer) &&
          ['default', 'one shot'].includes(primeProfile)
        ) {
          if (child.type === 'profile' && primeProfile === 'default') {
            totalGainAmountPromise.push(
              this.calculateCoopt(
                userId,
                maxLevel,
                percentage,
                [child.childId],
                mode,
                manualSteps,
                amount,
                true,
                typeAllowed,
              ),
            );
          } else if (child.type === 'profile' && primeProfile === 'one shot') {
            totalGainAmount += Number(child.coopt.offer.oneShot);
          }

          if (child.type === 'offer' && primeOffer === 'default') {
            totalGainAmountPromise.push(
              this.calculateCoopt(
                userId,
                maxLevel,
                percentage,
                [child.childId],
                mode,
                manualSteps,
                amount,
                true,
                typeAllowed,
              ),
            );
          } else if (child.type === 'offer' && primeOffer === 'one shot') {
            totalGainAmount += Number(child.coopt.offer.oneShot);
          }
        } else if (primeProfile === 'default' || primeOffer === 'default') {
          totalGainAmountPromise.push(
            this.calculateCoopt(
              userId,
              maxLevel,
              percentage,
              [child.childId],
              mode,
              manualSteps,
              amount,
              true,
              typeAllowed,
            ),
          );
        } else totalGainAmount += Number(child.coopt?.offer?.oneShot);
      });

      await Promise.all(totalGainAmountPromise).then((GainList) => {
        GainList.forEach((gain) => {
          totalGainAmount += Number(gain);
        });
      });

      return totalGainAmount;
    }
  };

  async getNoeud(
    userId: string,
    type: 'offer' | 'profile' | 'all',
  ): Promise<any | undefined> {
    const noeud = await this.CooptEngine.findOne({ userId });
    if (noeud) {
      let settings = await this.cooptEngineSettingsService.findSettingByUserId(
        userId,
      );
      if (!settings) {
        settings = await this.cooptEngineSettingsService.findValidSetting();
      }
      let gainAmount = 0;
      if (type === 'all') {
        const gainAmountOffer = await this.calculateCoopt(
          userId,
          settings.maxLevel,
          settings.percentage,
          noeud.listOfChildId,
          settings.mode === 'auto percentage'
            ? 'AUTO'
            : settings.mode === 'manual percentage'
            ? 'MANUAL'
            : 'ONESHOT',
          settings.manualSteps,
          settings.mode === 'one shot' ? Number(settings.amount) : 0,
          false,
          'offer',
        );
        const gainAmountProfile = await this.calculateCoopt(
          userId,
          settings.maxLevel,
          settings.percentage,
          noeud.listOfChildId,
          settings.mode === 'auto percentage'
            ? 'AUTO'
            : settings.mode === 'manual percentage'
            ? 'MANUAL'
            : 'ONESHOT',
          settings.manualSteps,
          settings.mode === 'one shot' ? Number(settings.amount) : 0,
          false,
          'profile',
        );
        gainAmount = gainAmountOffer + gainAmountProfile;
      } else {
        gainAmount = await this.calculateCoopt(
          userId,
          settings.maxLevel,
          settings.percentage,
          noeud.listOfChildId,
          settings.mode === 'auto percentage'
            ? 'AUTO'
            : settings.mode === 'manual percentage'
            ? 'MANUAL'
            : 'ONESHOT',
          settings.manualSteps,
          settings.mode === 'one shot' ? Number(settings.amount) : 0,
          false,
          type,
        );
      }

      return { noeud, gainAmount };
    } else {
      throw new HttpException('Noeud Not Found ', HttpStatus.NOT_FOUND);
    }
  }

  GetListOfChildsAmountsWithStatus = async (
    userId: string,
    maxLevel: number,
    percentage: string,
    listOfChildId: any,
    mode: 'AUTO' | 'MANUAL' | 'ONESHOT',
    manualSteps: Step[],
    amount: number,
    callFromInside: boolean,
    typeAllowed: 'offer' | 'profile' | 'all',
    month,
  ) => {
    let gain = 0;
    let percentageToCal = Number(percentage);
    let listOfChildIdRec = listOfChildId;
    let oldParent = [];
    const res = [];
    let level = 1;
    if (callFromInside) {
      while (true && !isEmpty(listOfChildIdRec) && !isNil(listOfChildIdRec)) {
        if (level === 1) {
          const arrayOfPromise = [];
          listOfChildIdRec?.forEach(async (child) => {
            arrayOfPromise.push(
              this.cooptationService.findCooptationByCooptedId(child, userId),
            );
          });
          await Promise.all(arrayOfPromise).then((list) => {
            res.push({ level, list, listOfChildId: listOfChildIdRec });
          });
        }
        const arrayOfPromiseChilds = [];
        listOfChildIdRec?.forEach(async (child) => {
          arrayOfPromiseChilds.push(
            this.CooptEngine.findOne({ userId: child, type: typeAllowed }),
          );
        });
        oldParent = listOfChildIdRec;
        listOfChildIdRec = [];
        await Promise.all(arrayOfPromiseChilds).then(
          async (listOfChildIdNoeud) => {
            listOfChildIdNoeud.forEach((noeud) => {
              listOfChildIdRec = listOfChildIdRec.concat(noeud.listOfChildId);
            });

            level += 1;
          },
        );

        const arrayOfPromiseChildsNoeud = [];
        listOfChildIdRec?.forEach(async (child) => {
          arrayOfPromiseChildsNoeud.push(
            this.CooptEngine.findOne({ userId: child, type: typeAllowed }), //typeallowed +++++
          );
        });
        await Promise.all(arrayOfPromiseChildsNoeud).then(
          async (listOfChildIdNoeud) => {
            if (!isEmpty(oldParent)) {
              const listOfChildWithChildren = [];
              oldParent.forEach((parent) => {
                _.compact(listOfChildIdNoeud).forEach((child) => {
                  if (child.parentId.equals(parent)) {
                    listOfChildWithChildren.push(child);
                  }
                });
              });

              //in case of double child one from profile and one from offer
              const resultfinal = [];

              const obj = _.groupBy(listOfChildWithChildren, 'userId');
              Object.keys(obj).forEach((key) => {
                const listUser = obj[key];
                if (listUser.length > 1) {
                  const ctype = listUser[0].type;
                  resultfinal.push(listUser[0]);
                  listUser.slice(1, listUser.length).forEach((noeud) => {
                    const obj = noeud;
                    Object.assign(obj, {
                      type: ctype === 'offer' ? 'profile' : 'offer',
                    });
                    resultfinal.push(obj);
                  });
                } else {
                  resultfinal.push(listUser[0]);
                }
              });

              listOfChildIdRec =
                typeAllowed === 'all'
                  ? resultfinal.map((noeud) => noeud.userId)
                  : resultfinal
                      .filter((noeud) => noeud.type === typeAllowed)
                      .map((noeud) => noeud.userId);
            }
          },
        );

        if (level > 1) {
          const arrayOfPromise = [];
          listOfChildIdRec?.forEach(async (child) => {
            arrayOfPromise.push(
              this.cooptationService.findCooptationByCooptedId(child, userId),
            );
          });
          await Promise.all(arrayOfPromise).then((list) => {
            res.push({ level, list, listOfChildId: listOfChildIdRec });
          });
        }

        if (level >= maxLevel) {
          break;
        }
      }

      const finalRes = [];
      res.forEach((obj) => {
        const list = [];
        obj.listOfChildId.forEach((child) => {
          const coopt = obj.list.find((coopt) => {
            return coopt?.candidat?._id.equals(child);
          });

          list.push({ user: child, cooptation: coopt });
        });
        finalRes.push({ level: obj.level, list });
      });

      const finalResult = [];

      if (mode === 'AUTO') {
        finalRes
          .filter((el) => el.level <= maxLevel)
          .forEach((obj) => {
            obj.list.forEach((el) => {
              const useTJM = new Types.ObjectId(userId).equals(
                el?.cooptation?.offer?.create_by?._id,
              )
                ? true
                : el?.cooptation?.candidat?.useTJM;

              const apportAmount = el?.cooptation?.apportAmount;

              if (
                !isNil(el?.cooptation?.candidat?.profileData?.TJM) &&
                useTJM
              ) {
                if (
                  !isNil(apportAmount) &&
                  !isEmpty(apportAmount) &&
                  !isNaN(Number(apportAmount)) &&
                  Number(apportAmount) >= 0
                ) {
                  const TJM = el?.cooptation?.candidat?.profileData?.TJM;
                  gain += Number(apportAmount);
                  const gainToAdd = Number(apportAmount);
                  finalResult.push({
                    TJM,
                    gain: gainToAdd,
                    user: el?.cooptation.candidat._id,
                    useTJM: useTJM,
                    type: mode,
                  });
                } else {
                  const TJM = el?.cooptation?.candidat?.profileData?.TJM;
                  gain += (Number(percentageToCal) / 100) * Number(TJM);
                  const gainToAdd =
                    (Number(percentageToCal) / 100) * Number(TJM);
                  finalResult.push({
                    TJM,
                    gain: gainToAdd,
                    user: el?.cooptation.candidat._id,
                    useTJM: useTJM,
                    type: mode,
                  });
                }
              } else {
                const TJM = el?.cooptation?.candidat?.profileData?.TJM;
                finalResult.push({
                  TJM,
                  useTJM: useTJM,
                  gain: 0,
                  user: el?.cooptation?.candidat?._id,
                  type: mode,
                });
              }
            });
            percentageToCal /= 2;
          });
      } else if (mode === 'MANUAL') {
        finalRes
          .filter((el) => el.level <= maxLevel)
          .forEach((obj) => {
            const percentage = manualSteps.find(
              (step) => Number(step.level) === Number(obj.level),
            )?.percentage;
            obj.list.forEach((el) => {
              const useTJM = new Types.ObjectId(userId).equals(
                el?.cooptation?.offer?.create_by?._id,
              )
                ? true
                : el?.cooptation?.candidat?.useTJM;
              const apportAmount = el?.cooptation?.apportAmount;

              if (
                !isNil(el?.cooptation?.candidat?.profileData?.TJM) &&
                useTJM
              ) {
                if (
                  !isNil(apportAmount) &&
                  !isEmpty(apportAmount) &&
                  !isNaN(Number(apportAmount)) &&
                  Number(apportAmount) >= 0
                ) {
                  const TJM = el.cooptation?.candidat?.profileData?.TJM;
                  gain += Number(apportAmount);
                  const gainToAdd = Number(apportAmount);
                  finalResult.push({
                    TJM,
                    useTJM: useTJM,
                    gain: gainToAdd,
                    user: el?.cooptation.candidat._id,
                    type: mode,
                  });
                } else {
                  const TJM = el.cooptation?.candidat?.profileData?.TJM;
                  gain += (Number(percentage) / 100) * Number(TJM);
                  const gainToAdd = (Number(percentage) / 100) * Number(TJM);
                  finalResult.push({
                    TJM,
                    useTJM: useTJM,
                    gain: gainToAdd,
                    user: el?.cooptation.candidat._id,
                    type: mode,
                  });
                }
              } else {
                const TJM = el?.cooptation?.candidat?.profileData?.TJM;
                finalResult.push({
                  TJM,
                  useTJM: useTJM,
                  gain: 0,
                  user: el?.cooptation?.candidat?._id,
                  type: mode,
                });
              }
            });
          });
      } else {
        listOfChildId.forEach((el) => {
          finalResult.push({
            TJM: 0,
            gain: amount,
            user: el,
            type: 'one shot',
          });
        });
      }

      return finalResult;
    } else {
      const arrayOfPromiseNoeud = [];
      let listOfChildWithChildren = [];
      let totalGainAmount = 0;
      listOfChildIdRec.forEach((child) => {
        if (typeAllowed === 'all') {
          arrayOfPromiseNoeud.push(
            this.CooptEngine.findOne({ userId: child, parentId: userId }),
          );
        } else {
          arrayOfPromiseNoeud.push(
            this.CooptEngine.findOne({
              userId: child,
              type: typeAllowed,
              parentId: userId,
            }),
          );
        }
      });
      await Promise.all(arrayOfPromiseNoeud).then((listOfChildIdNoeud) => {
        listOfChildWithChildren = _.compact(listOfChildIdNoeud);
      });
      //in case of double child one from cooptation and one from offfer
      const resultfinal = [];

      const obj = _.groupBy(listOfChildWithChildren, 'userId');
      Object.keys(obj).forEach((key) => {
        const listUser = obj[key];
        if (listUser.length > 1) {
          const ctype = listUser[0].type;
          resultfinal.push(listUser[0]);
          listUser.slice(1, listUser.length).forEach((noeud) => {
            const obj = noeud;
            Object.assign(obj, {
              type: ctype === 'offer' ? 'profile' : 'offer',
            });
            resultfinal.push(obj);
          });
        } else {
          resultfinal.push(listUser[0]);
        }
      });

      listOfChildIdRec =
        typeAllowed === 'all'
          ? listOfChildId
          : resultfinal
              .filter((noeud) => noeud.type === typeAllowed)
              .map((noeud) => noeud.userId);

      const arrayOfCooptChild = [];
      listOfChildIdRec?.forEach(async (child) => {
        arrayOfCooptChild.push(
          this.cooptationService.findCooptationByCooptedId(child),
        );
      });

      await Promise.all(arrayOfCooptChild).then((list) => {
        listOfChildWithChildren = [];

        const uniquelist = _.uniq(listOfChildIdRec);
        const targetedID = [];
        uniquelist.forEach((childId: any) => {
          const coopt = list.find((coopt) => {
            return coopt?.candidat?._id.equals(childId);
          });

          const obj = _.groupBy(resultfinal, 'userId');

          if (
            obj[childId].length > 1 &&
            !targetedID.find((id) => id.equals(childId))
          ) {
            listOfChildWithChildren.push({ childId, coopt, type: 'offer' });
            listOfChildWithChildren.push({ childId, coopt, type: 'profile' });
            targetedID.push(childId);
          } else if (!targetedID.find((id) => id.equals(childId))) {
            listOfChildWithChildren.push({
              childId,
              coopt,
              type: obj[childId][0].type,
            });
          }
        });
      });

      if (typeAllowed !== 'all') {
        listOfChildWithChildren = listOfChildWithChildren.filter(
          (noeud) => noeud.type === typeAllowed,
        );
      }

      const listOfChildsAmountsWithStatus = [];

      const arrayOfPromiseOfCRA = [];

      listOfChildWithChildren.forEach((el) => {
        arrayOfPromiseOfCRA.push(
          this.cRAService.getMonthNBDaysWorkedStatus(
            el?.coopt?.candidat._id,
            month,
          ),
        );
      });

      let listOfCRA = [];
      await Promise.all(arrayOfPromiseOfCRA).then((res) => {
        listOfCRA = res;
      });

      const totalGainAmountPromise = [];
      listOfChildWithChildren.forEach((child) => {
        const primeProfile = child?.coopt?.primeProfile;
        const primeOffer = child?.coopt?.primeOffer;
        if (
          ['default', 'one shot'].includes(primeOffer) &&
          ['default', 'one shot'].includes(primeProfile)
        ) {
          if (child.type === 'profile' && primeProfile === 'default') {
            totalGainAmountPromise.push(
              this.GetListOfChildsAmountsWithStatus(
                userId,
                maxLevel,
                percentage,
                [child.childId],
                mode,
                manualSteps,
                amount,
                true,
                typeAllowed,
                month,
              ),
            );
          } else if (child.type === 'profile' && primeProfile === 'one shot') {
            totalGainAmount += Number(child.coopt.offer.oneShot);

            const workedDays = listOfCRA.find((cra) =>
              cra.userId?.equals(child?.coopt?.candidat._id),
            );
            const gain = Number(child.coopt.offer.oneShot);
            const totalGainAmountGain =
              workedDays.status === 'validated' ? workedDays.nbDays * gain : 0;
            listOfChildsAmountsWithStatus.push({
              user: child?.coopt?.candidat,
              useTJM: new Types.ObjectId(userId).equals(
                child?.coopt?.offer?.create_by?._id,
              )
                ? true
                : child?.coopt?.candidat?.useTJM,
              idOffer: child?.coopt?.offer?.create_by?._id,
              craStatus: workedDays.status,
              workedDays: workedDays.nbDays,
              gain,
              totalGainAmount: totalGainAmountGain,
              TJM: 0,
              typeAllowed,
              type: 'one shot',
              childType: 'profile',
            });
          }

          if (child.type === 'offer' && primeOffer === 'default') {
            totalGainAmountPromise.push(
              this.GetListOfChildsAmountsWithStatus(
                userId,
                maxLevel,
                percentage,
                [child.childId],
                mode,
                manualSteps,
                amount,
                true,
                typeAllowed,
                month,
              ),
            );
          } else if (child.type === 'offer' && primeOffer === 'one shot') {
            totalGainAmount += Number(child.coopt.offer.oneShot);

            const workedDays = listOfCRA.find((cra) =>
              cra.userId.equals(child?.coopt?.candidat._id),
            );
            const gain = Number(child.coopt.offer.oneShot);

            const totalGainAmountGain =
              workedDays.status === 'validated' ? workedDays.nbDays * gain : 0;
            listOfChildsAmountsWithStatus.push({
              user: child?.coopt?.candidat,
              useTJM: new Types.ObjectId(userId).equals(
                child?.coopt?.offer?.create_by?._id,
              )
                ? true
                : child?.coopt?.candidat?.useTJM,
              idOffer: child?.coopt?.offer?.create_by?._id,
              craStatus: workedDays.status,
              workedDays: workedDays.nbDays,
              gain,
              totalGainAmount: totalGainAmountGain,
              TJM: 0,
              typeAllowed,
              type: 'one shot',
              childType: 'offer',
            });
          }
        } else if (primeProfile === 'default' || primeOffer === 'default') {
          totalGainAmountPromise.push(
            this.GetListOfChildsAmountsWithStatus(
              userId,
              maxLevel,
              percentage,
              [child.childId],
              mode,
              manualSteps,
              amount,
              true,
              typeAllowed,
              month,
            ),
          );
        } else {
          totalGainAmount += Number(child.coopt?.offer?.oneShot);

          const workedDays = listOfCRA.find((cra) =>
            cra?.userId?.equals(child?.coopt?.candidat._id),
          );
          const gain = Number(child.coopt?.offer?.oneShot);

          const totalGainAmountGain =
            workedDays?.status === 'validated' ? workedDays?.nbDays * gain : 0;
          listOfChildsAmountsWithStatus.push({
            user: child?.coopt?.candidat,
            useTJM: new Types.ObjectId(userId).equals(
              child?.coopt?.offer?.create_by?._id,
            )
              ? true
              : child?.coopt?.candidat?.useTJM,
            craStatus: workedDays?.status,
            idOffer: child?.coopt?.offer?.create_by?._id,
            workedDays: workedDays?.nbDays,
            gain,
            totalGainAmount: totalGainAmountGain,
            TJM: 0,
            typeAllowed,
            type: 'one shot',
            childType: child.type,
          });
        }
      });

      await Promise.all(totalGainAmountPromise).then((finalResult) => {
        finalResult.forEach((subRes) => {
          subRes.forEach((result) => {
            //console.log('ttttttttttttttttt', result);
            const workedDays = listOfCRA.find((cra) =>
              cra.userId?.equals(result.user),
            );
            const gain = Number(result.gain);

            const totalGainAmountGain =
              workedDays?.status === 'validated'
                ? workedDays?.nbDays * gain
                : 0;
            listOfChildsAmountsWithStatus.push({
              user: result.user,
              useTJM: result.useTJM,
              craStatus: workedDays?.status,
              workedDays: workedDays?.nbDays,
              gain,
              type: result.type,
              totalGainAmount: totalGainAmountGain,
              TJM: result.TJM,
              typeAllowed,
              childType: 'default',
            });
          });
        });
      });

      return listOfChildsAmountsWithStatus;
    }
  };

  async getCagnotteByUserId(
    userId: string,
    month: string = moment().format('YYYY-MM'),
    internalUse?: boolean,
  ): Promise<any | undefined> {
    const noeud = await this.CooptEngine.findOne({ userId });
    if (noeud) {
      let settings = await this.cooptEngineSettingsService.findSettingByUserId(
        userId,
      );
      if (!settings) {
        settings = await this.cooptEngineSettingsService.findValidSetting();
      }
      const resOffer = await this.GetListOfChildsAmountsWithStatus(
        userId,
        settings.maxLevel,
        settings.percentage,
        noeud.listOfChildId,
        settings.mode === 'auto percentage'
          ? 'AUTO'
          : settings.mode === 'manual percentage'
          ? 'MANUAL'
          : 'ONESHOT',
        settings.manualSteps,
        settings.mode === 'one shot' ? Number(settings.amount) : 0,
        false,
        'offer',
        month,
      );
      const resProfile = await this.GetListOfChildsAmountsWithStatus(
        userId,
        settings.maxLevel,
        settings.percentage,
        noeud.listOfChildId,
        settings.mode === 'auto percentage'
          ? 'AUTO'
          : settings.mode === 'manual percentage'
          ? 'MANUAL'
          : 'ONESHOT',
        settings.manualSteps,
        settings.mode === 'one shot' ? Number(settings.amount) : 0,
        false,
        'profile',
        month,
      );
      const res = resProfile.concat(resOffer);

      return res;
    } else {
      if (!internalUse) {
        throw new HttpException('Noeud Not Found ', HttpStatus.NOT_FOUND);
      } else return [];
    }
  }

  async getTree(): Promise<CooptEngine[] | undefined> {
    const CooptEngine = await this.CooptEngine.find().populate([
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

    if (!CooptEngine) {
      throw new HttpException('No CooptEngine is Found ', HttpStatus.NOT_FOUND);
    } else {
      return CooptEngine;
    }
  }
  async removeNoeud(
    userId: string,
    adminId: string,
  ): Promise<CooptEngine | undefined> {
    const noeud = await this.CooptEngine.findOne({ userId });
    const listOfChilds = noeud.listOfChildId;

    if (!isNil(adminId)) {
      const arrayOfPromise = [];
      listOfChilds?.forEach(async (child) => {
        arrayOfPromise.push(
          this.CooptEngine.findOneAndUpdate(
            { userId: child },
            { $set: { parentId: adminId } }, //noeud.parentId if to set parent of deleted noeud as new parent
          ),
        );
      });

      await Promise.all(arrayOfPromise);

      const parentNoeud = await this.CooptEngine.findOne({
        userId: noeud.parentId,
      });

      await this.CooptEngine.findOneAndUpdate(
        { _id: parentNoeud._id },
        { $pull: { listOfChildId: new Types.ObjectId(userId) } },
        { new: true },
      );
    }

    const CooptEngine = await this.CooptEngine.findOneAndDelete({
      userId,
    });

    if (!CooptEngine) {
      throw new HttpException('CooptEngine Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return CooptEngine;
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
      // remove childId from admin childs
      await this.CooptEngine.findOneAndUpdate(
        { userId: adminId },
        { $pull: { listOfChildId: new Types.ObjectId(userId) } },
      );

      // add userId to new parentId childLists
      await this.CooptEngine.findOneAndUpdate(
        { userId: newParentId },
        { $push: { listOfChildId: new Types.ObjectId(userId) } },
      );

      // update userID parentId
      await this.CooptEngine.findOneAndUpdate(
        { userId: userId },
        {
          $set: {
            parentId: new Types.ObjectId(newParentId),
            offerId: offerId,
          },
        },
      );
      return { message: 'success' };
    } // case offer
    else if (type === 'offer') {
      await this.CooptEngine.deleteMany({ userId: userId, type: 'offer' });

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
      await this.CooptEngine.findOneAndUpdate(
        { userId: adminId },
        { $pull: { listOfChildId: new Types.ObjectId(userId) } },
      );
      // add userId to new parentId childLists
      await this.CooptEngine.findOneAndUpdate(
        { userId: newParentId },
        { $push: { listOfChildId: new Types.ObjectId(userId) } },
      );

      // update userID
      await this.CooptEngine.findOneAndUpdate(
        { userId: userId },
        {
          $set: {
            parentId: new Types.ObjectId(newParentId),
            offerId: offerId,
            type: 'profile',
          },
        },
      );
      const noeudUser = await this.CooptEngine.findOne({ userId });

      await this.CooptEngine.deleteMany({ userId: userId, type: 'offer' });

      const newNoeud = await this.CooptEngine.create({
        userId: userId,
        parentId: newParentId,
        type: 'offer',
        offerId: offerId,
        listOfChildId: noeudUser.listOfChildId,
        isRoot: false,
      });
      await newNoeud.save();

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
    // case profile
    if (type === 'profile' || type === 'portage') {
      // check if there's offer relation with parent
      const noeud = await this.CooptEngine.find({
        userId: userId,
        type: 'offer',
        parentId: oldParent,
      });
      if (isEmpty(noeud) || isNil(noeud)) {
        // remove childId from ParentNoeud
        await this.CooptEngine.updateMany(
          { userId: oldParent },
          { $pull: { listOfChildId: new Types.ObjectId(userId) } },
        );
      }

      // check if already exist in list child of new Parent
      const noeudParent = await this.CooptEngine.find({
        userId: newParentId,
        listOfChildId: new Types.ObjectId(userId),
      });

      if (isEmpty(noeudParent) || isNil(noeudParent)) {
        // add userId to new parentId childLists
        await this.CooptEngine.findOneAndUpdate(
          { userId: newParentId },
          { $push: { listOfChildId: new Types.ObjectId(userId) } },
        );
      }

      // check if exist noeud with profile
      const noeudChild = await this.CooptEngine.find({
        userId: userId,
        type: 'profile',
      });
      if (!(isEmpty(noeudChild) || isNil(noeudChild))) {
        // update userID parentId
        await this.CooptEngine.findOneAndUpdate(
          { userId: userId, type: 'profile' },
          {
            $set: {
              parentId: new Types.ObjectId(newParentId),
              offerId: offerId,
            },
          },
        );
      } else {
        // create new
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
    } // case offer
    else if (type === 'offer') {
      // check if already exist in list child of new Parent
      const noeudParent = await this.CooptEngine.find({
        userId: newParentId,
        listOfChildId: new Types.ObjectId(userId),
      });
      if (isEmpty(noeudParent) || isNil(noeudParent)) {
        // add userId to new parentId childLists
        await this.CooptEngine.findOneAndUpdate(
          { userId: newParentId },
          { $push: { listOfChildId: new Types.ObjectId(userId) } },
        );
      }

      // check if there's profile relation with parent
      const noeud = await this.CooptEngine.find({
        userId: userId,
        type: 'profile',
        parentId: oldParent,
      });
      if (isEmpty(noeud) || isNil(noeud)) {
        // remove childId from ParentNoeud
        await this.CooptEngine.updateMany(
          { userId: oldParent },
          { $pull: { listOfChildId: new Types.ObjectId(userId) } },
        );
      }

      // check if exist noeud with profile
      const noeudChild = await this.CooptEngine.find({
        userId: userId,
        type: 'offer',
      });
      if (!(isEmpty(noeudChild) || isNil(noeudChild))) {
        // update userID parentId
        await this.CooptEngine.findOneAndUpdate(
          { userId: userId, type: 'offer' },
          {
            $set: {
              parentId: new Types.ObjectId(newParentId),
              offerId: offerId,
            },
          },
        );
      } else {
        // create new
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
      // remove childId from parent childs
      await this.CooptEngine.updateMany(
        { userId: oldParent },
        { $pull: { listOfChildId: new Types.ObjectId(userId) } },
      );

      // check if already exist in list child of new Parent
      const noeudParent = await this.CooptEngine.find({
        userId: newParentId,
        listOfChildId: new Types.ObjectId(userId),
      });
      if (isEmpty(noeudParent) || isNil(noeudParent)) {
        // add userId to new parentId childLists
        await this.CooptEngine.findOneAndUpdate(
          { userId: newParentId },
          { $push: { listOfChildId: new Types.ObjectId(userId) } },
        );
      }

      // update userID
      await this.CooptEngine.findOneAndUpdate(
        { userId: userId },
        {
          $set: {
            parentId: new Types.ObjectId(newParentId),
            offerId: offerId,
            type: 'profile',
          },
        },
      );
      const noeudUser = await this.CooptEngine.findOne({ userId });

      await this.CooptEngine.deleteMany({ userId: userId, type: 'offer' });

      const newNoeud = await this.CooptEngine.create({
        userId: userId,
        parentId: newParentId,
        type: 'offer',
        offerId: offerId,
        listOfChildId: noeudUser.listOfChildId,
        isRoot: false,
      });
      await newNoeud.save();

      return { message: 'success' };
    }
  }

  async removeNoeudAppliaction(
    userId: string,
  ): Promise<CooptEngine | undefined> {
    const noeud = await this.CooptEngine.findOne({ userId });

    const parentNoeud = await this.CooptEngine.findOne({
      userId: noeud.parentId,
    });

    const array = [];
    let exist = false;
    parentNoeud.listOfChildId.forEach((el: any) => {
      if (!exist && el.equals(new Types.ObjectId(userId))) {
        array.push(el);
        exist = true;
      } else if (!el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      }
    });

    await this.CooptEngine.updateOne(
      { _id: parentNoeud._id },
      { listOfChildId: array },
    );

    const CooptEngine = await this.CooptEngine.findOneAndDelete({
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
  ): Promise<CooptEngine | undefined> {
    const noeud = await this.CooptEngine.findOne({ userId, type: 'offer' });
    // const NewnoeudParent = await this.CooptEngine.findOne({
    //   userId: newParentId,
    // });

    const parentNoeud = await this.CooptEngine.findOne({
      userId: noeud.parentId,
    });

    const updateParent = await this.CooptEngine.findOneAndUpdate(
      { userId, type: 'offer' },
      {
        parentId: newParentId,
      },
    );

    await this.CooptEngine.findOneAndUpdate(
      { userId: newParentId },
      { $push: { listOfChildId: new Types.ObjectId(userId) } },
      { new: true },
    );

    const array = [];
    let exist = false;
    parentNoeud.listOfChildId.forEach((el: any) => {
      if (exist && el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      } else if (!exist && el.equals(new Types.ObjectId(userId))) {
        //array.push(el);
        exist = true;
      } else if (!el.equals(new Types.ObjectId(userId))) {
        array.push(el);
      }
    });

    await this.CooptEngine.updateOne(
      { _id: parentNoeud._id },
      { listOfChildId: array },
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

  async StandBy(userId: string): Promise<any | undefined> {
    try {
      await this.userService.deactivate(userId);
      await this.userService.updateuserTJM(userId, '0');
      await this.cooptationService.updateCooptationStatusForCandidat(
        userId,
        'desactivated',
      );
    } catch (err) {
      throw new HttpException(err, HttpStatus.NOT_FOUND);
    }
    return true;
  }

  async EndStandBy(userId: string): Promise<any | undefined> {
    try {
      await this.userService.activate(userId);
      await this.userService.updateuserTJM(userId, '0');
      await this.cooptationService.updateCooptationStatusForCandidat(
        userId,
        'accepted',
      );
    } catch (err) {
      throw new HttpException(err, HttpStatus.NOT_FOUND);
    }
    return true;
  }

  async getLisOfUserRec(
    maxLevel: number,
    listOfUserWithTJM: any,
    level: number,
    currentParent: any,
  ): Promise<any | []> {
    if (level >= maxLevel) {
      return listOfUserWithTJM;
    } else {
      return await this.cooptationService
        .findCooptationByCooptedIdByStatus(String(currentParent), 'accepted')
        .then(async (cooptation) => {
          if (cooptation) {
            const newprimeProfile = cooptation?.offer?.primeProfile;
            const newparentProfile = cooptation?.member?._id;

            if (newprimeProfile === 'default') {
              return await this.getLisOfUserRec(
                maxLevel,
                listOfUserWithTJM?.concat([
                  {
                    id: newparentProfile,
                  },
                ]),
                level + 1,
                newparentProfile,
              );
            } else {
              return await this.getLisOfUserRec(
                maxLevel,
                listOfUserWithTJM,
                level + 1,
                newparentProfile,
              );
            }
          } else {
            return listOfUserWithTJM;
          }
        })
        .catch((err) => {
          return listOfUserWithTJM;
        });
    }
  }

  async endofprocess(userId: string): Promise<any | undefined> {
    const endofprocessData =
      await this.endOfOfferProcessService.getValidByUserId(userId);
    const cooptation =
      await this.cooptationService.findCooptationByCooptedIdByStatus(
        userId,
        'accepted',
      );

    const TJM = endofprocessData?.userId?.profileData?.TJM;
    const nbWorkedDays = endofprocessData?.nbdays;
    //prime
    const primeOffer = cooptation?.primeOffer;
    const primeProfile = cooptation?.primeProfile;
    //parents
    const parentOffer = cooptation?.offer?.create_by?._id;
    const parentProfile = cooptation?.member?._id;

    const parentProfileTJM = cooptation?.member?.profileData?.TJM;
    //Config
    let settings = await this.cooptEngineSettingsService.findSettingByUserId(
      userId,
    );
    if (!settings) {
      settings = await this.cooptEngineSettingsService.findValidSetting();
    }
    let gainOfferparentOffer = 0;
    //offer
    if (primeOffer === 'default') {
      if (settings.mode === 'manual percentage') {
        const percentage = settings?.manualSteps?.find(
          (step) => Number(step.level) === 1,
        )?.percentage;

        gainOfferparentOffer = (Number(percentage) / 100) * Number(TJM);
        await this.cagnotteService.UpdatePrimeCagnotte(
          parentOffer,
          moment().format('YYYY-MM'),
          {
            prime: String(gainOfferparentOffer * nbWorkedDays),
            primeDescription: `end Of Offer for user ${cooptation?.candidat?.profileData?.header?.username} prime Offer`,
          },
        );
      } else if (settings.mode === 'auto percentage') {
        const percentage = settings?.percentage;
        gainOfferparentOffer = (Number(percentage) / 100) * Number(TJM);
        await this.cagnotteService.UpdatePrimeCagnotte(
          parentOffer,
          moment().format('YYYY-MM'),
          {
            prime: String(gainOfferparentOffer * nbWorkedDays),
            primeDescription: `end Of Offer for user ${cooptation?.candidat?.profileData?.header?.username} prime Offer`,
          },
        );
      }
    }
    //profile
    if (
      primeProfile === 'default' &&
      ['manual percentage', 'auto percentage'].includes(settings.mode)
    ) {
      const maxLevel = settings?.maxLevel;

      const listOfUserWithTJM = await this.getLisOfUserRec(
        maxLevel,
        [{ id: parentProfile }],
        1,
        parentProfile,
      );

      const listOfUserWithTJMAndLevel = [];
      const length = listOfUserWithTJM?.length;
      listOfUserWithTJM.forEach((user, i) => {
        if (length === 1) {
          listOfUserWithTJMAndLevel.push({ ...user, level: 1 });
        } else {
          //if (i < length - 1) {
          listOfUserWithTJMAndLevel.push({
            ...user,
            level: length - i,
          });
          //}
        }
      });

      if (settings?.mode === 'manual percentage') {
        const listOfPromise = [];

        listOfUserWithTJMAndLevel.forEach((el, i) => {
          const percentage = settings?.manualSteps?.find(
            (step) => Number(step.level) === i + 1,
          )?.percentage;

          const gainAmount =
            (Number(percentage) / 100) * Number(TJM) * nbWorkedDays;

          listOfPromise.push(
            this.cagnotteService.UpdatePrimeCagnotte(
              el.id,
              moment().format('YYYY-MM'),
              {
                prime: String(gainAmount),
                primeDescription: `end Of Offer for user ${cooptation?.candidat?.profileData?.header?.username} prime Profile`,
              },
            ),
          );
        });
        await Promise.all(listOfPromise);
      } else if (settings?.mode === 'auto percentage') {
        let percentage = Number(settings.percentage);
        const listOfPromise = [];
        listOfUserWithTJMAndLevel.forEach((el) => {
          const gainAmount =
            (Number(percentage) / 100) * Number(TJM) * nbWorkedDays;
          percentage = percentage / 2;
          listOfPromise.push(
            this.cagnotteService.UpdatePrimeCagnotte(
              el.id,
              moment().format('YYYY-MM'),
              {
                prime: String(gainAmount),
                primeDescription: `end Of Offer for user ${cooptation?.candidat?.profileData?.header?.username} prime Profile`,
              },
            ),
          );
        });
        await Promise.all(listOfPromise);
      }
    }

    return true;
  }
}
