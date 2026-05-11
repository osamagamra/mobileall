import {
  HttpException,
  HttpStatus,
  Injectable,
  forwardRef,
  Inject,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { forEach, isEmpty, isNil } from 'lodash';
import { Model, Types } from 'mongoose';
import { CooptEngineService } from 'src/coopt-engine/coopt-engine.service';
import { Cagnotte, CagnotteDocument } from './cagnotte.schema';
import { Cagnotte as CagnotteobJ, Prime } from './dtos/cagnotte.DTO';
import * as moment from 'moment';
import { CRAService } from 'src/CRA/cra.service';
import { CooptEngineDocument } from 'src/coopt-engine/coopt-engine.schema';
import * as _ from 'lodash';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { UserDocument } from 'src/user/user.schema';
import { extendMoment } from 'moment-range';
import { ObjectId } from 'mongodb';
import {
  shouldRunChangeStreamWatchers,
  shouldRunCronJobs,
} from '../common/runtime/run-modes';

@Injectable()
export class CagnotteService {
  constructor(
    @InjectModel('Cagnotte')
    private readonly Cagnotte: Model<CagnotteDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,

    private readonly cRAService: CRAService,
    @Inject(forwardRef(() => CooptEngineService))
    private readonly cooptEngineService: CooptEngineService,
    private readonly SocketGateway: SocketGateway,
  ) {}
  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.Cagnotte.watch<CagnotteDocument>([], {
      fullDocument: 'updateLookup', // get full document after action
    }).on('change', (e: any) => {
      if (['insert', 'update'].includes(e.operationType)) {
        this.SocketGateway.sendFromServerToClient('cagnotte', 'refetech');
      }
    });
  }

  async updateCagnotte(
    userId: string,
    month: string,
    body: CagnotteobJ,
  ): Promise<any> {
    try {
      const cagnotte = await this.Cagnotte.updateOne(
        { userId: userId, month: month },
        { $set: { 'list.$[t]': body } },
        { arrayFilters: [{ 't.user': body.user }] },
      );

      if (cagnotte) {
        return cagnotte;
      } else {
        throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async UpdatePaymentCagnotte(userId: string, month: string, status: string) {
    try {
      const cagnotte = await this.Cagnotte.updateOne(
        { userId: userId, month: month },
        { $set: { paymentStatus: status } },
      );

      if (cagnotte) {
        return cagnotte;
      } else {
        throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async UpdatePrimeCagnotte(userId: string, month: string, prime: Prime) {
    try {
      const cagnotte = await this.Cagnotte.findOneAndUpdate(
        { userId: userId, month: month },
        { $push: { primeList: { ...prime } } },
        { new: true },
      );
      if (cagnotte) {
        await this.getCagnotteByUserId(userId, month);
        return cagnotte;
      } else {
        throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async getListCagnotte(month: string) {
    if (!moment(month).isValid()) {
      throw new HttpException(
        'invalid month',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    const cagnotte = await this.Cagnotte.find({
      month: month,
    }).populate({ path: 'userId', model: 'User', select: 'profileData' });

    if (cagnotte) {
      return cagnotte;
    } else {
      throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
    }
  }
  async getList() {
    const cagnotte = await this.Cagnotte.find({});
    if (cagnotte) {
      return cagnotte;
    } else {
      throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
    }
  }

  async getAdminKPI(month: string) {
    if (!moment(month, 'YYYY-MM', true).isValid()) {
      throw new HttpException(
        'invalid month',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const yearStart = moment(month, 'YYYY-MM')
      .startOf('year')
      .format('YYYY-MM');
    const yearEnd = moment(month, 'YYYY-MM').endOf('year').format('YYYY-MM');

    const monthlyTotals = await this.Cagnotte.aggregate<{
      _id: string;
      totalThisMonth: number;
      extracted: number;
    }>([
      {
        $match: {
          $and: [
            { month: { $regex: /^\d{4}-\d{2}$/ } },
            { month: { $gte: yearStart, $lte: yearEnd } },
          ],
        },
      },
      {
        $group: {
          _id: '$month',
          totalThisMonth: {
            $sum: {
              $convert: {
                input: '$totalThisMonth',
                to: 'double',
                onError: 0,
                onNull: 0,
              },
            },
          },
          extracted: {
            $sum: {
              $convert: {
                input: '$extracted',
                to: 'double',
                onError: 0,
                onNull: 0,
              },
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const selectedMonth = monthlyTotals.find((entry) => entry._id === month);

    return {
      EarningData: monthlyTotals.map((entry) => Number(entry.totalThisMonth)),
      ExpenseData: monthlyTotals.map((entry) => -Number(entry.extracted)),
      MonthData: monthlyTotals.map((entry) => entry._id),
      sumEarningMonth: Number(selectedMonth?.totalThisMonth ?? 0),
      sumExpenseMonth: Number(selectedMonth?.extracted ?? 0),
    };
  }

  async getCagnotteByUserId(
    userId: string,
    month: string,
  ): Promise<any | undefined> {
    if (!moment(month).isValid()) {
      throw new HttpException(
        'invalid month',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    // if (String(moment().format('YYYY-MM')) !== month) {
    //   const Cagnotte = await this.Cagnotte.findOne({
    //     userId: userId,
    //     month: month,
    //   }).populate([
    //     { path: 'userId', model: 'User', select: 'profileData' },
    //     {
    //       path: 'list.user',
    //       model: 'User',
    //       select: 'profileData',
    //     },
    //   ]);
    //   if (Cagnotte) {
    //     return Cagnotte;
    //   } else {
    //     throw new HttpException('not found', HttpStatus.NOT_FOUND);
    //   }
    // } else {

    const Cagnotte = await this.Cagnotte.findOne({
      userId: userId,
      month: month,
    })
      .populate([
        { path: 'userId', model: 'User', select: 'profileData' },
        {
          path: 'list.user',
          model: 'User',
          select: ['profileData', 'dateOfStart', 'dateOfEnd'],
        },
      ])
      .lean();
    return {
      ...Cagnotte,
      list: Cagnotte.list.filter((el: any) => {
        if (
          !(_.isNil(el?.user?.dateOfEnd) || _.isEmpty(el?.user?.dateOfEnd)) &&
          moment(month, 'YYYY-MM').isAfter(
            moment(el?.user?.dateOfEnd, 'YYYY-MM-DD'),
            'month',
          )
        ) {
          return false;
        } else return true;
      }),
    };
    // }
  }

  async getCagnotteByUserIdKPI(userId: string) {
    const Cagnotte = await this.Cagnotte.find({
      userId: userId,
    });

    return Cagnotte;
  }

  async getCagnotteByUserIdMonthKPI(userId: string, month: string) {
    const Cagnotte = await this.Cagnotte.findOne({
      userId: userId,
      month: month,
    });

    return Cagnotte;
  }

  async genCagnotteByUserIDMonth(
    userId: string,
    month: string,
    listCagnotte: any,
  ) {
    let extractedAmount = 0;
    let paymentStatus = '';
    let primeList = [];
    const CagnotteEx = listCagnotte.find(
      (cagn) =>
        new Types.ObjectId(cagn.userId).equals(new Types.ObjectId(userId)) &&
        cagn.month === month,
    );

    if (CagnotteEx) {
      extractedAmount = Number(CagnotteEx.extracted);
      paymentStatus = CagnotteEx.paymentStatus;
      primeList = CagnotteEx.primeList;
    }

    await this.Cagnotte.deleteMany({
      userId: userId,
      month: month,
    });
    const cagnotte = await this.cooptEngineService.getCagnotteByUserId(
      userId,
      month,
      true,
    );
    //return cagnotte;
    const newcagnotte = cagnotte
      .filter((el) => el.useTJM)
      .map((cagn) => ({
        user: cagn.user?._id,
        craStatus: cagn.craStatus,
        typeAllowed: cagn.typeAllowed,
        prime: cagn.type,
        workedDays: cagn.workedDays,
        gain: cagn.gain,
        totalGainAmount:
          cagn.type === 'one shot'
            ? cagn.gain
            : cagn.craStatus === 'validated'
            ? cagn.gain * cagn.workedDays
            : 0,
        TJM: cagn.TJM,
        status: cagn.craStatus === 'validated' ? 'earned' : 'not earned',
      }));

    const listOfUserToExtract = newcagnotte.filter((ele) =>
      isNil(ele.craStatus),
    );

    const arrayOfPromiseOfCRA = [];

    listOfUserToExtract.forEach((el) => {
      arrayOfPromiseOfCRA.push(
        this.cRAService.getMonthNBDaysWorkedStatus(el.user, month),
      );
    });

    let craList = [];
    await Promise.all(arrayOfPromiseOfCRA).then((res) => {
      craList = res;
    });

    const listOfUserOneShot = newcagnotte.filter(
      (ele: any) => ele.prime === 'one shot' && ele.status === 'earned',
    );

    //Update OneShot User
    const arrayOfPromiseOfOneShot = [];

    listOfUserOneShot.forEach((el: any) => {
      arrayOfPromiseOfOneShot.push(
        this.cooptEngineService.updateOneShotUser(el.user, el.typeAllowed),
      );
    });

    await Promise.all(arrayOfPromiseOfOneShot);

    const arrayOfPromiseOfOneShotNoeud = [];
    let listOneShotNoeud = [];

    listOfUserOneShot.forEach((el: any) => {
      arrayOfPromiseOfOneShotNoeud.push(
        this.cooptEngineService.getNoeudByUserId(el.user),
      );
    });

    await Promise.all(arrayOfPromiseOfOneShotNoeud).then((res) => {
      listOneShotNoeud = res;
    });

    const resultFinal = newcagnotte.map((elem) => {
      const noeud = listOneShotNoeud.find((n) => n[0].userId.equals(elem.user));

      if (isNil(elem.craStatus)) {
        const cra = craList.find((cra) => cra.userId?.equals(elem.user));
        return {
          ...elem,
          totalGainAmount:
            elem.type === 'one shot'
              ? elem.gain
              : cra?.status === 'validated'
              ? elem.gain * (cra ? cra?.nbDays : 0)
              : 0,
          craStatus: cra ? cra?.status : 'cra not found',
          workedDays: cra ? cra?.nbDays : 0,
          status: cra
            ? cra?.status === 'validated'
              ? 'earned'
              : 'not earned'
            : 'not earned',
          month: noeud ? noeud[0].month : 'NONE',
          oneShotCheck: noeud ? noeud[0].oneShotCheck : false,
        };
      } else {
        return {
          ...elem,
          month: noeud ? noeud[0].month : 'NONE',
          oneShotCheck: noeud ? noeud[0].oneShotCheck : false,
        };
      }
    });

    let oldremaining = 0;

    const OldCagnotte = listCagnotte.find(
      (cagn) =>
        new Types.ObjectId(cagn.userId).equals(new Types.ObjectId(userId)) &&
        cagn.month ===
          String(
            moment(month, 'YYYY-MM').subtract(1, 'month').format('YYYY-MM'),
          ),
    );

    if (OldCagnotte) {
      oldremaining = Number(OldCagnotte.remaining);
    }

    let totalAmountThisMonth = 0;
    const totalPrime = _.sumBy(primeList, function (o) {
      return Number(o.prime);
    });

    resultFinal?.map((g) => {
      if (
        g.prime === 'one shot' &&
        g.oneShotCheck === true &&
        g.month === month
      ) {
        totalAmountThisMonth += g.gain;
      } else {
        totalAmountThisMonth += g.totalGainAmount;
      }
    });

    const cagnotteAdd = await this.Cagnotte.create({
      userId: userId,
      month, //String(moment(month, 'YYYY-MM').format('YYYY-MM'))
      totalThisMonth: String(Number(totalAmountThisMonth) + Number(totalPrime)),
      remaining: String(
        Number(totalAmountThisMonth) +
          Number(oldremaining) -
          Number(extractedAmount) +
          Number(totalPrime),
      ),
      extracted: extractedAmount,
      list: resultFinal,
      primeList: primeList,
      paymentStatus: paymentStatus,
    });
    await cagnotteAdd.save();
  }

  async runcagnotteJob() {
    const listOfUsers = await this.userModel.find().select('-ability');

    const listCagnotte = await this.Cagnotte.find();
    const arrayPromises = [];

    listOfUsers.forEach((el) => {
      arrayPromises.push(
        this.genCagnotteByUserIDMonth(
          el._id,
          moment().format('YYYY-MM'),
          listCagnotte,
        ),
      );
    });
    await Promise.all(arrayPromises);
    return { message: 'job done' };
  }
  async startCroneCagnotte() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`0 */3 * * *`, async () => {
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(
        `RUNING CRONJOB cagnotte ==== > ${moment().format('YYYY-MM-DD')}`,
      );
      await this.runcagnotteJob();
    });

    this.schedulerRegistry.addCronJob('threeHoursCagnotte', job);
    job.start();
  }

  async reGenCagnotteByUserIDMonth(
    userId: string,
    month: string,
    listCagnotte: any,
    amountToAdd: number,
  ) {
    const cagnotteEx = listCagnotte.find((el) => el.month === month);

    if (!cagnotteEx) {
      const cagnotteAdd = await this.Cagnotte.create({
        userId: userId,
        month: month,
        list: [],
        totalThisMonth: String(Number(amountToAdd)),
        remaining: String(Number(amountToAdd)),
        primeList: [],
        paymentStatus: '',
      });

      await cagnotteAdd.save();
      return cagnotteAdd;
    } else {
      const cagnotteUpdated = await this.Cagnotte.findOneAndUpdate(
        {
          userId,
          month,
        },
        {
          remaining: String(Number(cagnotteEx.remaining) + Number(amountToAdd)),
        },
      );

      return cagnotteUpdated;
    }
  }

  async updateCagnotteManualy(
    userId: string,
    month: string,
    body: any,
  ): Promise<any> {
    try {
      const cagnotteEx = await this.Cagnotte.findOne({
        userId: userId,
        month: month,
      });

      let amountToAdd = 0;
      body?.list?.map((g: any) => {
        amountToAdd += Number(g.totalGainAmount);
      });

      if (!cagnotteEx) {
        const cagnotteAdd = await this.Cagnotte.create({
          userId: userId,
          month: month,
          list: body?.list.map((user) => ({
            ...user,
            user: typeof user.user === 'object' ? user.user.value : user.user,
            prime: user.prime,
            typeAllowed:
              typeof user.typeAllowed === 'object'
                ? user.typeAllowed.value
                : user.typeAllowed,
            craStatus: user.craStatus,
            workedDays: Number(user.workedDays),
            gain: Number(user.gain),
            totalGainAmount: Number(user.totalGainAmount),
            TJM: user.TJM,
            status: 'earned',
            month: user.month,
            oneShotCheck: user.oneShotCheck,
            isManual: true,
          })),
          extracted: Number(body.extracted),
          totalThisMonth: String(Number(amountToAdd)),
          remaining: String(Number(amountToAdd) - Number(body.extracted)),
          primeList: [],
          paymentStatus: '',
        });

        await cagnotteAdd.save();
      } else {
        const newList = [...cagnotteEx.list];

        body?.list?.forEach((user: any) => {
          const exist = cagnotteEx.list.findIndex(
            (el) =>
              new Types.ObjectId(el.user).equals(
                new Types.ObjectId(
                  typeof user.user === 'object' ? user.user.value : user.user,
                ),
              ) && user.typeAllowed.value === el.typeAllowed,
          );
          const obj = {
            user: typeof user.user === 'object' ? user.user.value : user.user,
            prime: user.prime,
            typeAllowed:
              typeof user.typeAllowed === 'object'
                ? user.typeAllowed.value
                : user.typeAllowed,
            craStatus: user.craStatus,
            workedDays: Number(user.workedDays),
            gain: Number(user.gain),
            totalGainAmount: Number(user.totalGainAmount),
            TJM: user.TJM,
            status: 'earned',
            month: user.month,
            oneShotCheck: user.oneShotCheck,
            isManual: true,
          };
          if (exist < 0) {
            //new elm
            newList.push(obj);
          } else {
            //old elm
            newList[exist] = obj;
          }
        });

        // const cagnotteOld = await this.Cagnotte.findOne({
        //   userId: userId,
        //   month: month,
        // });

        let oldamount = 0;
        cagnotteEx.list
          .filter((el) => el.isManual)
          ?.map((g: any) => {
            oldamount += Number(g.totalGainAmount);
          });

        amountToAdd = Number(amountToAdd) - Number(oldamount);

        const cagnotte = await this.Cagnotte.findOneAndUpdate(
          {
            userId: userId,
            month: month,
          },
          {
            list: newList,
            extracted: Number(body.extracted) + Number(cagnotteEx.extracted),
            totalThisMonth: String(
              Number(cagnotteEx.totalThisMonth) + Number(amountToAdd),
            ),
            remaining: String(
              Number(cagnotteEx.remaining) +
                Number(amountToAdd) -
                Number(body.extracted),
            ),
          },
        );
      }

      const momentX = extendMoment(moment);

      const listCagnotteByUser = await this.Cagnotte.find({ userId: userId });
      const arrayPromises = [];
      const monthList = [];

      const range = momentX.range(
        moment(month, 'YYYY-MM').add(1, 'month'),
        moment().subtract(1, 'month'),
      );

      Array.from(range.by('month')).forEach((el) => {
        monthList.push(moment(el).format('YYYY-MM'));
      });

      monthList.forEach((month) => {
        arrayPromises.push(
          this.reGenCagnotteByUserIDMonth(
            userId,
            month,
            listCagnotteByUser,
            Number(amountToAdd) -
              (!isNaN(Number(body.extracted)) ? Number(body.extracted) : 0),
          ),
        );
      });

      await Promise.all(arrayPromises);

      // Run For Current Month
      // await this.genCagnotteByUserIDMonth(
      //   userId,
      //   moment().format('YYYY-MM'),
      //   listCagnotteByUser,
      // );

      return monthList;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async deleteCagnotteManualy(
    userId: string,
    month: string,
    userIdToDelete: string,
    typeAllowedToDelete: string,
  ): Promise<any> {
    try {
      const cagnotteEx = await this.Cagnotte.findOne({
        userId: userId,
        month: month,
      });

      const typeAllowedTodelete =
        typeAllowedToDelete === 'NA' ? '' : typeAllowedToDelete;

      const newList = cagnotteEx.list.filter(
        (el: any) =>
          !(
            el.typeAllowed === typeAllowedTodelete &&
            new Types.ObjectId(el.user).equals(
              new Types.ObjectId(userIdToDelete),
            )
          ),
      );

      const amountToAdd = cagnotteEx.list.find(
        (el) =>
          new Types.ObjectId(el.user).equals(
            new Types.ObjectId(userIdToDelete),
          ) && el.typeAllowed === typeAllowedTodelete,
      ).totalGainAmount;

      const cagnotte = await this.Cagnotte.findOneAndUpdate(
        {
          userId: userId,
          month: month,
        },
        {
          list: newList,
          totalThisMonth: String(
            Number(cagnotteEx.totalThisMonth) - Number(amountToAdd),
          ),
          remaining: String(Number(cagnotteEx.remaining) - Number(amountToAdd)),
        },
      );

      if (cagnotte) {
        const momentX = extendMoment(moment);

        const listCagnotteByUser = await this.Cagnotte.find({ userId: userId });
        const arrayPromises = [];
        const monthList = [];

        const range = momentX.range(
          moment(month, 'YYYY-MM').add(1, 'month'),
          moment().subtract(1, 'month'),
        );

        Array.from(range.by('month')).forEach((el) => {
          monthList.push(moment(el).format('YYYY-MM'));
        });

        monthList.forEach((month) => {
          arrayPromises.push(
            this.reGenCagnotteByUserIDMonth(
              userId,
              month,
              listCagnotteByUser,
              -Number(amountToAdd),
            ),
          );
        });

        await Promise.all(arrayPromises);

        // Run For Current Month
        // await this.genCagnotteByUserIDMonth(
        //   userId,
        //   moment().format('YYYY-MM'),
        //   listCagnotteByUser,
        // );

        return monthList;
      } else {
        throw new HttpException('cagnotte not found', HttpStatus.NOT_FOUND);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }
}
