/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable prettier/prettier */
import {
  Injectable,
  HttpException,
  HttpStatus,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { Model, Types, mongo } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import Holidays, * as HolidayDefinition from 'date-holidays';
import {
  Invoice as InvoicesSchema,
  InvoiceDocument,
} from 'src/invoice/Invoice.schema';
import * as _ from 'lodash';
import * as moment from 'moment';
import { InvoiceDto } from 'src/invoice/InvoiceDto';
import { UserService } from 'src/user/user.service';
import { NotificationService } from 'src/notification/notification.service';
import { ConsumerService } from 'src/kafka/consumer.service';
import { Consumer, Kafka } from 'kafkajs';
import { PaymentDocument } from 'src/payment/payment.schema';
import { CompteResService } from './../compteResultat/compte-res.service';
import { forEach } from 'lodash';
import { isEmpty } from 'lodash';
import { CRAService } from 'src/CRA/cra.service';
import { CraConfigService } from 'src/configuration/CRAconfig/craConfig.service';
import { variableDePaieConfigService } from 'src/variableDePaieConfig/variableDePaieConfig.service';
import { NoteFraisService } from 'src/NoteFrais/NoteFrais.service';
import { InvoiceSettingsService } from 'src/configuration/InvoiceSettings/invoiceSettings.service';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { DashService } from './../Dash/Dash.service';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { shouldRunCronJobs } from '../common/runtime/run-modes';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class InvoiceService {
  constructor(
    @InjectModel('Invoice')
    private readonly InvoiceModule: Model<InvoiceDocument>,
    private readonly userService: UserService,
    private readonly CRAService: CRAService,
    private readonly CraConfigService: CraConfigService,
    private readonly vpConfigService: variableDePaieConfigService,
    private readonly DashService: DashService,
    private readonly NoteFraisService: NoteFraisService,
    private readonly invoiceSettingsService: InvoiceSettingsService,
    @Inject(forwardRef(() => CompteResService))
    private readonly compteResService: CompteResService,
    private readonly notificationService: NotificationService,
    @InjectModel('Payment')
    private readonly PaymentModule: Model<PaymentDocument>,
    private readonly consumerService: ConsumerService,
    private readonly SocketGateway: SocketGateway,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /** Extrait le mois YYYY-MM depuis un numFact (fonctionne aussi pour les avoirs AV202603-X) */
  private monthFromNumFact(numFact: string): string {
    const cleaned = String(numFact || '').replace(/^AV/i, ''); // supprime le préfixe AV
    const prefix = cleaned.split('-')[0]; // ex: '202603'
    if (prefix && prefix.length === 6) {
      return moment(prefix, 'YYYYMM').format('YYYY-MM');
    }
    return null;
  }

  private readonly kafka = new Kafka({
    brokers: ['localhost:9092'],
  });
  private readonly consumers: Consumer[] = [];
  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  // async createInvoice(message: any) {
  //   if (message && message.value.toString() != 'message') {
  //     const newpay = JSON.parse(message.value.toString());
  //     const existpay = await this.PaymentModule.findById(newpay._id);
  //     if (existpay && existpay.paymentStatus === 'ToInvice') {
  //       //Add Invoice
  //       const existInvoice = await this.InvoiceModule.findOne({
  //         month: String(moment(newpay.createdDate).format('YYYY-MM')),
  //         client: newpay.receiver,
  //       });

  //       if (existInvoice) {
  //         await this.InvoiceModule.findOneAndUpdate(
  //           {
  //             _id: existInvoice._id,
  //           },
  //           { $push: { paymentList: { ...newpay } } },
  //           { new: true },
  //         );

  //         const InvoicetoUpdate = await this.InvoiceModule.findById(
  //           existInvoice._id,
  //         ).populate([
  //           {
  //             path: 'client',
  //             select: ['profileData.header', 'profileData.userAbout'],
  //           },
  //           {
  //             path: 'created_by',
  //             select: ['profileData.header', 'profileData.userAbout'],
  //           },
  //           {
  //             path: 'paymentList',
  //             model: 'Payment',
  //             populate: [
  //               {
  //                 path: 'payer',
  //                 model: 'User',
  //               },
  //               {
  //                 path: 'payer',
  //                 model: 'User',
  //                 select: ['profileData.header', 'profileData.userAbout'],
  //               },
  //               {
  //                 path: 'receiver',
  //                 model: 'User',
  //                 select: ['profileData.header', 'profileData.userAbout'],
  //               },
  //             ],
  //           },
  //         ]);

  //         const total = _.sumBy(InvoicetoUpdate.paymentList, function (o) {
  //           return Number(o.paymentAmount);
  //         });

  //         await this.InvoiceModule.findByIdAndUpdate(existInvoice._id, {
  //           total: total,
  //         });
  //       } else {
  //         const payList = [newpay._id];
  //         const total = _.sumBy(payList, function (o) {
  //           return Number(o.paymentAmount);
  //         });
  //         const invoice = await this.InvoiceModule.create({
  //           client: newpay.receiver,
  //           created_by: newpay.payer,
  //           paymentList: payList,
  //           total: String(total),
  //           note: '',
  //           month: String(moment(newpay.createdDate).format('YYYY-MM')),
  //         });
  //         return invoice.save();
  //       }

  //       await this.PaymentModule.findByIdAndUpdate(newpay._id, {
  //         payer: newpay.payer,
  //         paymentStatus: 'valid',
  //         description: newpay.description,
  //         statusDate: String(moment().format('YYYY-MM')),
  //         updatedBy: newpay.updatedBy,
  //       });
  //     }
  //   }
  // }

  async startWatching() {
    // console.log('startWatchingKafkaInvoice');
    // // to test you need to change the consumer
    // const consumer = this.kafka.consumer({ groupId: process.env.KAFKAID });
    // await consumer.connect();
    // await consumer.subscribe({ topics: ['invoice'], fromBeginning: true });
    // await consumer.run({
    //   partitionsConsumedConcurrently: 99999,
    //   autoCommit: false,
    //   eachMessage: async ({ topic, partition, message, heartbeat, pause }) => {
    //     console.log('invoiced');
    //     if (topic === 'invoice') {
    //       await this.createInvoice(message);
    //     }
    //   },
    // });
    // await consumer.describeGroup();
  }

  async onApplicationShutdown() {
    for (const consumer of this.consumers) {
      await consumer.disconnect();
    }
  }

  async UpdateInvoice(id: string, Invoice: InvoiceDto): Promise<any> {
    try {
      const Oldinvoice = await this.InvoiceModule.findById(id);
      let newnumFact;

      if (Invoice.numFact.length !== 0) {
        newnumFact = Invoice.numFact;

        if (Oldinvoice.numFact.localeCompare(Invoice.numFact) !== 0) {
          const Newinvoice = await this.InvoiceModule.findOne({
            numFact: Invoice.numFact,
          });

          if (Newinvoice) {
            throw new HttpException(`NumFact Exist`, HttpStatus.BAD_REQUEST);
          } else {
            const invoice = await this.InvoiceModule.findByIdAndUpdate(id, {
              ...Invoice,
              dateofsent:
                Invoice.statussent === 'sent'
                  ? moment().format('MMMM Do, YYYY, h:mma')
                  : '',

              dateofvalidation:
                Invoice.status === 'valid'
                  ? moment().format('MMMM Do, YYYY, h:mma')
                  : '',
              numFact: newnumFact,
            });

            invoice.save();

            const invoiceupdated = await this.InvoiceModule.findById(
              id,
            ).populate([
              {
                path: 'receiver',
              },
              {
                path: 'list',
                populate: [
                  {
                    path: 'description',
                    model: 'User',
                  },
                ],
              },
            ]);
            const updateMonth = moment(Invoice.dateFact || Oldinvoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM');
            this.eventEmitter.emit('dashboard.refresh', { month: updateMonth });
            return invoiceupdated;
          }
        }
      } else {
        const extractedData = Oldinvoice.numFact.split('-');
        newnumFact = `${moment(Oldinvoice.dateFact, 'YYYY-MM-DD').format(
          'YYYYMM',
        )}-${extractedData[1] + 1}`;
      }

      const invoice = await this.InvoiceModule.findByIdAndUpdate(id, {
        ...Invoice,
        dateofsent:
          Invoice.statussent === 'sent'
            ? moment().format('MMMM Do, YYYY, h:mma')
            : '',

        dateofvalidation:
          Invoice.status === 'valid'
            ? moment().format('MMMM Do, YYYY, h:mma')
            : '',

        numFact: newnumFact,
      });
      invoice.save();

      const invoiceupdated = await this.InvoiceModule.findById(id).populate([
        {
          path: 'receiver',
        },
        {
          path: 'list',
          populate: [
            {
              path: 'description',
              model: 'User',
            },
          ],
        },
      ]);
      this.eventEmitter.emit('dashboard.refresh', {
        month: moment(Invoice.dateFact || Oldinvoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
      });
      return invoiceupdated;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async UpdateInvoiceNumFact(
    newPurchaseorder: string,
    date: string,
    userId: string,
  ): Promise<any> {
    try {
      const Oldinvoices: any = await this.InvoiceModule.find({
        numFact: {
          $regex: `${date.replace('-', '') ?? ''}.*`,
          $options: 'i',
        },
      }).lean();

      const invoiceFiltred = Oldinvoices.find(
        (el: any) => el?.list[0]?.description === userId,
      );

      await this.InvoiceModule.findByIdAndUpdate(invoiceFiltred?._id, {
        ...invoiceFiltred,
        purchaseorder: newPurchaseorder,
      });
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateStatusPayMany(
    statuspay: string,
    InvoicesIDs: string[],
  ): Promise<any> {
    try {
      const invoices = await this.InvoiceModule.updateMany(
        { _id: { $in: InvoicesIDs } },
        { $set: { statuspay: statuspay } },
      );
      return invoices;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  //to optimize ....
  async addInvoice(Invoice: InvoiceDto): Promise<any> {
    try {
      if (Invoice?.status !== 'avoir') {
        let lastInvoice: any = {};

        const invoices = await this.InvoiceModule.find({
          numFact: { $regex: /^(?!AV).*/ },
        });

        const sorted_obj = _.sortBy(invoices, [
          function (invoice) {
            return Number(invoice.numFact.split('-')[1]);
          },
        ]);

        lastInvoice = sorted_obj[sorted_obj.length - 1];

        const extractedData = Number(lastInvoice.numFact.split('-')[1]) + 1;
        const newnumFact = `${moment(Invoice.dateFact, 'YYYY-MM-DD').format(
          'YYYYMM',
        )}-${extractedData}`;

        const invoice = await this.InvoiceModule.create({
          ...Invoice,
          numFact: newnumFact,
        });
        await invoice.save();
        this.eventEmitter.emit('dashboard.refresh', {
          month: moment(Invoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
        });
        return invoice;
      } else {
        let lastInvoice: any = {};

        const invoices = await this.InvoiceModule.find({
          numFact: { $regex: /^(AV).*/ },
        });

        const sorted_obj = _.sortBy(invoices, [
          function (invoice) {
            return Number(invoice.numFact.split('-')[1]);
          },
        ]);

        lastInvoice = sorted_obj[sorted_obj.length - 1];

        const extractedData = Number(lastInvoice.numFact.split('-')[1]) + 1;
        const newnumFact = `${Invoice.numFact.split('-')[0]}-${extractedData}`;

        const newnumFactAV = `AV${newnumFact}`;

        const invoice = await this.InvoiceModule.create({
          ...Invoice,
          numFact: newnumFactAV,
          linkedfact: Invoice.numFact,
        });
        await invoice.save();

        const Oldinvoice = await this.InvoiceModule.findOneAndUpdate(
          {
            numFact: Invoice.numFact,
          },
          {
            status: `avoir ${newnumFactAV}`,
          },
        );

        if (Invoice.dateFact) this.eventEmitter.emit('dashboard.refresh', {
          month: moment(Invoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
        });
        return invoice;
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  // Start From CRA

  async getinvoiceDataFromCra(
    CRAData: any,
    validateCra: boolean,
    InvoiceSettings: any,
  ): Promise<any> {
    try {
      if (validateCra && CRAData.status !== 'validated') {
        await this.CRAService.updatecrastatus(
          CRAData?._id,
          'validated',
          '',
          '',
        );
      }

      const hd = new (HolidayDefinition as any)('FR') as Holidays;

      const CONF: any = await this.CraConfigService.findCraConfigByUserId(
        CRAData?.userId?._id,
      );

      const CRAconf: any = CONF?.clientCompanyRef;
      let HNOUser = '0';
      let HNOObj = null;
      let AstreintesObj = null;
      let TotalHNO = 0;

      let TotalAstreintes = 0;

      let TJMperHr = Number(
        Number(
          CRAData?.userId?.jobStatus === 'CDI'
            ? CRAData?.userId?.profileData?.TJM
            : CRAData?.userId?.factTJM ?? 0,
        ) / Number(CRAconf?.coefTJM),
      );

      if (CRAconf) {
        const HNO: any = CRAData?.listOfActivity.filter(
          (ev: any) =>
            ev.extendedProps.categorie.toUpperCase() ===
              'travail'.toUpperCase() &&
            ev.extendedProps.activity.toUpperCase() === 'HNO'.toUpperCase(),
        );

        const astreintes: any = CRAData?.listOfActivity.filter(
          (ev: any) =>
            ev.extendedProps.categorie.toUpperCase() ===
              'travail'.toUpperCase() &&
            'Astreintes'
              .toUpperCase()
              .includes(ev.extendedProps.activity.toUpperCase()),
        );

        const Tickets = Number(CRAData?.totalTickets ?? '0');
        //let TotalHNO = 0;
        let PerTickets = 0.05;

        //Persontage de majoration
        let lundi_Vendredi_jour = 0;
        let lundi_Vendredi_Nuit = 0;
        let samedi_jour = 0;
        let samedi_nuit = 0;

        let dimanche_jour = 0;
        let dimanche_nuit = 0;

        let jour_ferie = 0;
        let weekend_ferie = 0;

        let lundi_Vendredi_jour_Astreintes = 0;
        let lundi_Vendredi_Nuit_Astreintes = 0;
        let samedi_jour_Astreintes = 0;
        let samedi_nuit_Astreintes = 0;

        let dimanche_jour_Astreintes = 0;
        let dimanche_nuit_Astreintes = 0;

        let jour_ferie_Astreintes = 0;
        let weekend_ferie_Astreintes = 0;

        if (
          CRAconf?.caseOption === 'HNO' ||
          CRAconf?.caseOption === 'Astreintes'
        ) {
          //Persontage de majoration

          lundi_Vendredi_jour = Number(CRAconf?.caseHNO?.lundi_Vendredi_jour);
          lundi_Vendredi_Nuit = Number(CRAconf?.caseHNO?.lundi_Vendredi_Nuit);

          samedi_jour = Number(CRAconf?.caseHNO?.samedi_jour);
          samedi_nuit = Number(CRAconf?.caseHNO?.samedi_nuit);

          dimanche_jour = Number(CRAconf?.caseHNO?.dimanche_jour);
          dimanche_nuit = Number(CRAconf?.caseHNO?.dimanche_nuit);

          jour_ferie = Number(CRAconf?.caseHNO?.jour_ferie);
          weekend_ferie = Number(CRAconf?.caseHNO?.weekend_ferie);

          //Persontage de majoration

          lundi_Vendredi_jour_Astreintes = Number(
            CRAconf?.caseAstreintes?.lundi_Vendredi_jour_Astreintes,
          );
          lundi_Vendredi_Nuit_Astreintes = Number(
            CRAconf?.caseAstreintes?.lundi_Vendredi_Nuit_Astreintes,
          );

          samedi_jour_Astreintes = Number(
            CRAconf?.caseAstreintes?.samedi_jour_Astreintes,
          );
          samedi_nuit_Astreintes = Number(
            CRAconf?.caseAstreintes?.samedi_nuit_Astreintes,
          );

          dimanche_jour_Astreintes = Number(
            CRAconf?.caseAstreintes?.dimanche_jour_Astreintes,
          );
          dimanche_nuit_Astreintes = Number(
            CRAconf?.caseAstreintes?.dimanche_nuit_Astreintes,
          );

          jour_ferie_Astreintes = Number(
            CRAconf?.caseAstreintes?.jour_ferie_Astreintes,
          );
          weekend_ferie_Astreintes = Number(
            CRAconf?.caseAstreintes?.weekend_ferie_Astreintes,
          );
        } else {
          PerTickets = Number(CRAconf?.caseTicketTJMPercentage);
        }

        let price = 0;
        let price_Astreintes = 0;

        if (HNO || Tickets !== 0 || astreintes) {
          if (Tickets === 0 && HNO && astreintes) {
            HNO.forEach((el) => {
              // lundi_Vendredi_Nuit / lundi_Vendredi_jour
              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() !== 6 &&
                moment(el.start, 'YYYY-MM-DD').weekday() !== 0
              ) {
                if (
                  CRAconf?.typeHNO?.toUpperCase() ===
                  'pourcentage'?.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (lundi_Vendredi_jour / 100) *
                        TJMperHr;
                  } else {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (lundi_Vendredi_Nuit / 100) *
                        TJMperHr;
                  }

                } else {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) *
                        Number(lundi_Vendredi_jour);
                  } else {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) *
                        Number(lundi_Vendredi_Nuit);
                  }
                }
              }

              // samedi_jour / samedi_nuit

              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() === 6
              ) {
                if (
                  CRAconf?.typeHNO?.toUpperCase() ===
                  'pourcentage'?.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (samedi_jour / 100) *
                        TJMperHr;
                  } else {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (samedi_nuit / 100) *
                        TJMperHr;
                  }

                } else {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(samedi_jour);
                  } else {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(samedi_nuit);
                  }
                }
              }

              //   dimanche_nuit  / dimanche_jour

              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() === 0
              ) {
                if (
                  CRAconf?.typeHNO?.toUpperCase() ===
                  'pourcentage'?.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (dimanche_jour / 100) *
                        TJMperHr;
                  } else {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (dimanche_nuit / 100) *
                        TJMperHr;
                  }

                } else {
                  if (
                    el?.extendedProps?.DN?.toUpperCase() ===
                    'DAY'?.toUpperCase()
                  ) {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(dimanche_jour);
                  } else {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(dimanche_nuit);
                  }
                }
              }

              //    jour_ferie  / weekend_ferie

              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                if (
                  CRAconf?.typeHNO?.toUpperCase() ===
                  'pourcentage'?.toUpperCase()
                ) {
                  if (
                    moment(el.start, 'YYYY-MM-DD').weekday() === 0 ||
                    moment(el.start, 'YYYY-MM-DD').weekday() === 6
                  ) {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (weekend_ferie / 100) *
                        TJMperHr;
                  } else {
                    price =
                      price +
                      //(Number(el.extendedProps?.HNO) +
                      Number(el.extendedProps?.HNO) *
                        (jour_ferie / 100) *
                        TJMperHr;
                  }
                } else {
                  if (
                    moment(el.start, 'YYYY-MM-DD').weekday() === 0 ||
                    moment(el.start, 'YYYY-MM-DD').weekday() === 6
                  ) {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(weekend_ferie);
                  } else {
                    price =
                      price +
                      Number(el.extendedProps?.HNO) * Number(jour_ferie);
                  }
                }
              }
            });

            if (CRAconf.typeDHAstreintes === 'D') {
              TJMperHr = Number(TJMperHr) * Number(CRAconf?.coefTJM);
            }

            astreintes.forEach((el: any) => {
              let nbAsst = 1;
              if (CRAconf.typeDHAstreintes !== 'D') {
                const startTime = moment(el.extendedProps.startTime, 'HH:mm'); // Example: 10:30 AM
                const endTime = moment(el.extendedProps.endTime, 'HH:mm'); // Example: 12:06 PM

                // Calculate the difference
                const duration = moment.duration(endTime.diff(startTime));
                nbAsst = Math.abs(duration.asHours());
              }

              // lundi_Vendredi_Nuit_Astreintes / lundi_Vendredi_jour
              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() !== 6 &&
                moment(el.start, 'YYYY-MM-DD').weekday() !== 0
              ) {
                if (
                  CRAconf?.typeAstreintes.toUpperCase() ===
                  'pourcentage'.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase()
                  ) {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(el.extendedProps.HNO) +
                      Number(nbAsst) *
                        (lundi_Vendredi_jour_Astreintes / 100) *
                        TJMperHr;
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (lundi_Vendredi_Nuit_Astreintes / 100) *
                        TJMperHr;
                  }
                } else {
                  if (el?.extendedProps?.DN === 'DAY') {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(lundi_Vendredi_jour_Astreintes);
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(lundi_Vendredi_Nuit_Astreintes);

                    // console.log(
                    //   "Astreintes lundi_Vendredi_Nuit",
                    //   String(moment(el.start, "YYYY-MM-DD")),
                    //   Number(nbAsst) *
                    //     Number(lundi_Vendredi_Nuit_Astreintes)
                    // );
                  }
                }
              }

              // samedi_jour_Astreintes / samedi_nuit_Astreintes

              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() === 6
              ) {
                if (
                  CRAconf?.typeAstreintes.toUpperCase() ===
                  'pourcentage'.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase()
                  ) {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (samedi_jour_Astreintes / 100) *
                        TJMperHr;
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (samedi_nuit_Astreintes / 100) *
                        TJMperHr;
                  }

                } else {
                  if (el?.extendedProps?.DN === 'DAY') {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(samedi_jour_Astreintes);
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(samedi_nuit_Astreintes);
                  }
                }

              }

              //   dimanche_nuit_Astreintes  / dimanche_jour_Astreintes

              if (
                !hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD'))) &&
                moment(el.start, 'YYYY-MM-DD').weekday() === 0
              ) {
                if (
                  CRAconf?.typeAstreintes.toUpperCase() ===
                  'pourcentage'.toUpperCase()
                ) {
                  if (
                    el?.extendedProps?.DN.toUpperCase() === 'DAY'.toUpperCase()
                  ) {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (dimanche_jour_Astreintes / 100) *
                        TJMperHr;
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (dimanche_nuit_Astreintes / 100) *
                        TJMperHr;
                  }

                } else {
                  if (el?.extendedProps?.DN === 'DAY') {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(dimanche_jour_Astreintes);
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(dimanche_nuit_Astreintes);
                  }
                }

              }

              //    jour_ferie_Astreintes  / weekend_ferie_Astreintes

              if (hd.isHoliday(String(moment(el.start, 'YYYY-MM-DD')))) {
                if (
                  CRAconf?.typeAstreintes.toUpperCase() ===
                  'pourcentage'.toUpperCase()
                ) {
                  if (
                    moment(el.start, 'YYYY-MM-DD').weekday() === 0 ||
                    moment(el.start, 'YYYY-MM-DD').weekday() === 6
                  ) {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) *
                        (weekend_ferie_Astreintes / 100) *
                        TJMperHr;
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      //(Number(nbAsst) +
                      Number(nbAsst) * (jour_ferie_Astreintes / 100) * TJMperHr;
                  }
                } else {
                  if (
                    moment(el.start, 'YYYY-MM-DD').weekday() === 0 ||
                    moment(el.start, 'YYYY-MM-DD').weekday() === 6
                  ) {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(weekend_ferie_Astreintes);
                  } else {
                    price_Astreintes =
                      price_Astreintes +
                      Number(nbAsst) * Number(jour_ferie_Astreintes);
                  }
                }

              }
            });

            TotalHNO = _.sumBy(HNO, function (o: any) {
              return Number(o.extendedProps?.HNO);
            });

            if (CRAconf.typeDHAstreintes !== 'D') {
              TotalAstreintes = _.sumBy(astreintes, function (o: any) {
                const startTime = moment(o.extendedProps.startTime, 'HH:mm'); // Example: 10:30 AM
                const endTime = moment(o.extendedProps.endTime, 'HH:mm'); // Example: 12:06 PM

                // Calculate the difference
                const duration = moment.duration(endTime.diff(startTime));
                duration.asHours();

                return Number(duration.asHours());
              });
            } else {
              TotalAstreintes = astreintes?.length;
            }
          } else {
            price =
              Number(Tickets) *
              (Number(PerTickets) *
                Number(
                  CRAData?.userId?.jobStatus === 'CDI'
                    ? CRAData?.userId?.profileData?.TJM
                    : CRAData?.userId?.factTJM,
                ));
          }

          HNOUser = price.toFixed(2);

          if (price !== 0) {
            HNOObj = {
              description: CRAData?.userId?._id,
              qty: Tickets === 0 ? 1 : Number(Tickets),
              unit: 'HNO',
              price:
                Tickets === 0
                  ? price.toFixed(2)
                  : PerTickets *
                    Number(
                      CRAData?.userId?.jobStatus === 'CDI'
                        ? CRAData?.userId?.profileData?.TJM
                        : CRAData?.userId?.factTJM,
                    ),
              totalamount:
                Tickets === 0
                  ? price.toFixed(2)
                  : PerTickets *
                    Number(
                      CRAData?.userId?.jobStatus === 'CDI'
                        ? CRAData?.userId?.profileData?.TJM
                        : CRAData?.userId?.factTJM,
                    ),
              note: `${
                Tickets === 0
                  ? `Total HNO : ${TotalHNO} (Hr) \n
                  ${CRAData.descriptionCRA}
                  `
                  : `Total Tickets : ${Tickets}`
              } `,
            };
          }

          if (price_Astreintes !== 0) {
            AstreintesObj = {
              description: CRAData?.userId?._id,
              qty: Tickets === 0 ? 1 : Number(Tickets),
              unit: 'astreintes',
              price: price_Astreintes.toFixed(2),
              totalamount: price_Astreintes.toFixed(2),
              note: `${`Total Astreintes : ${TotalAstreintes} (Hr)`} `,
            };
          }
        } else {
          HNOUser = '0';
          HNOObj = null;
          AstreintesObj = null;
        }
      }

      const month = moment(CRAData.date, 'YYYY-MM');

      const startOfMonth = month.startOf('month').format('YYYY-MM-DD');
      const endOfMonth = month
        .month(month.month() + 1)
        .startOf('month')
        .format('YYYY-MM-DD');

      let totalnb = 0;
      CRAData?.listOfActivity
        .filter(
          (ev) =>
            ev.extendedProps?.categorie === 'travail' &&
            ev.extendedProps?.activity !== 'HNO',
        )
        .filter(
          (ev) =>
            moment(ev.start).isSameOrAfter(startOfMonth) &&
            moment(ev.end).isSameOrBefore(endOfMonth),
        )
        .forEach((ev) => {
          const diffday = moment(ev.end).diff(moment(ev.start), 'days');
          if (diffday === 0) {
            totalnb = totalnb + Number(ev.extendedProps?.nb);
          } else {
            totalnb += diffday * Number(ev.extendedProps?.nb);
          }
        });

      let ListInvoice = [];

      let NDF = [];
      let NDFObj = null;

      const res = await this.NoteFraisService.findNoteFraisByUserAndMonth(
        CRAData?.userId._id,
        moment(CRAData.date, 'YYYY-MM').format('YYYY-MM'),
      );

      NDF = res.filter(
        (el) => el.status === 'validated' && el.refacturable === true,
      );

      if (!isEmpty(NDF)) {
        NDFObj = {
          description: CRAData?.userId?._id,
          qty: 1,
          unit: 'NDF',
          price: _.sumBy(NDF, function (o) {
            return Number(o.amount);
          }),
          totalamount: _.sumBy(NDF, function (o) {
            return Number(o.amount);
          }),
          note: `NDF`,
        };
      }

      ListInvoice = [
        {
          description: CRAData?.userId?._id,
          date: CRAData?.date,
          qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
          totalamount: String(
            Number(
              CRAData?.userId?.jobStatus === 'CDI'
                ? CRAData?.userId?.profileData?.TJM
                : CRAData?.userId?.factTJM ?? 0,
            ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
          ),
          unit: 'Jours',
          price: String(
            CRAData?.userId?.jobStatus === 'CDI'
              ? CRAData?.userId?.profileData?.TJM
              : CRAData?.userId?.factTJM,
          ),
          note: '',
        },
      ];

      if (HNOObj) {
        ListInvoice.push(HNOObj);
      }

      if (NDFObj) {
        ListInvoice.push(NDFObj);
      }

      if (AstreintesObj) {
        ListInvoice.push(AstreintesObj);
      }

      // if (HNOObj && !NDFObj && !AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),

      //       note: '',
      //     },
      //     HNOObj,
      //   ];
      // } else if (!HNOObj && NDFObj && !AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //     NDFObj,
      //   ];
      // } else if (HNOObj && NDFObj && !AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //     HNOObj,
      //     NDFObj,
      //   ];
      // } else if (HNOObj && NDFObj && AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //     HNOObj,
      //     NDFObj,
      //     AstreintesObj,
      //   ];
      // } else if (!HNOObj && NDFObj && AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //     NDFObj,
      //     AstreintesObj,
      //   ];
      // } else if (!HNOObj && !NDFObj && AstreintesObj) {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //     AstreintesObj,
      //   ];
      // } else {
      //   ListInvoice = [
      //     {
      //       description: CRAData?.userId?._id,
      //       date: CRAData?.date,
      //       qty: CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb,
      //       totalamount: String(
      //         Number(
      //           CRAData?.userId?.jobStatus === 'CDI'
      //             ? CRAData?.userId?.profileData?.TJM
      //             : CRAData?.userId?.factTJM ?? 0,
      //         ) * Number(CRAData?.userId?.jobType === 'fortait' ? 18 : totalnb),
      //       ),
      //       unit: 'Jours',
      //       price: String(
      //         CRAData?.userId?.jobStatus === 'CDI'
      //           ? CRAData?.userId?.profileData?.TJM
      //           : CRAData?.userId?.factTJM,
      //       ),
      //       note: '',
      //     },
      //   ];
      // }

      const invoice = {
        craId: CRAData._id,
        receiver: CRAData?.userId?.client?._id,
        numFact: '00000',
        defaultFooter: CRAData?.userId?.client?.affacturage
          ? InvoiceSettings?.defaultFooterAffacturage
          : InvoiceSettings?.defaultFooter,
        purchaseorder: InvoiceSettings?.purchaseorderListConfig.filter(
          (el) => el?.user === CRAData?.userId._id,
        )[0]?.purchaseorder,
        dateFact: String(
          moment(CRAData.date).endOf('month').format('YYYY-MM-DD'),
        ),
        condPay: CRAData?.userId?.client?.condPay,
        duedate: String(
          moment(CRAData.date)
            .endOf('month')
            .add(Number(CRAData?.userId?.client?.condPay), 'days')
            .format('YYYY-MM-DD'),
        ),
        totalamount: _.sumBy(ListInvoice, function (o) {
          return Number(o.totalamount);
        }),
        list: ListInvoice,
      };

      return invoice;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async addinvoiceFromCra(
    CRA: any,
    validateCra: boolean,
    InvoiceSettings?: any,
  ): Promise<any> {
    try {
      let InvoiceSetting = InvoiceSettings;
      if (!InvoiceSettings) {
        InvoiceSetting =
          await this.invoiceSettingsService.findinvoiceSettingsEnabled();
      }

      const invoice = await this.getinvoiceDataFromCra(
        CRA,
        validateCra,
        InvoiceSetting,
      );

      let lastInvoice: any = {};

      const invoices = await this.InvoiceModule.find({
        numFact: { $regex: /^(?!AV).*/ },
      });

      const sorted_obj = _.sortBy(invoices, [
        function (invoice) {
          return Number(invoice?.numFact?.split('-')[1]);
        },
      ]);

      lastInvoice = sorted_obj[sorted_obj?.length - 1];

      let extractedData = Number(lastInvoice?.numFact?.split('-')[1]);

      if (lastInvoice) {
        extractedData = extractedData + 1;
      } else {
        extractedData = 1;
      }

      const newnumFact = `${moment(invoice?.dateFact, 'YYYY-MM-DD').format(
        'YYYYMM',
      )}-${extractedData}`;

      const res = await this.InvoiceModule.create({
        ...invoice,
        numFact: newnumFact,
      });

      await res.save();

      await this.CRAService.updatecralinkInvoice(invoice.craId, res?._id);

      if (invoice?.dateFact) this.eventEmitter.emit('dashboard.refresh', {
        month: moment(invoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
      });

      this.SocketGateway.sendFromServerToClient('list-cra', 'refetech');

      return invoice;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async addinvoicesFrombatch(invoice: any): Promise<any> {
    try {
      const res = await this.InvoiceModule.create(invoice);
      await res.save();

      await this.CRAService.updatecralinkInvoice(invoice.craId, res?._id);

      if (invoice?.dateFact) this.eventEmitter.emit('dashboard.refresh', {
        month: moment(invoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
      });

      return res;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async collectInvoicesFromcra(cra: any[], validateCra: boolean): Promise<any> {
    try {
      const InvoiceSettings: any =
        await this.invoiceSettingsService.findinvoiceSettingsEnabled();

      const arrayOfPromiseDataInvoice = [];
      for (const el of cra) {
        arrayOfPromiseDataInvoice.push(
          this.getinvoiceDataFromCra(el, validateCra, InvoiceSettings),
        );
      }

      const invoices = await Promise.all(arrayOfPromiseDataInvoice).then(
        (resulta) => {
          return _.compact(resulta);
        },
      );

      return invoices;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async addInvoices(cra: any[]): Promise<any> {
    try {
      const invoices = await this.collectInvoicesFromcra(cra, false);

      if (!isEmpty(invoices)) {
        let lastInvoice: any = {};

        const invoicesData = await this.InvoiceModule.find({
          numFact: { $regex: /^(?!AV).*/ },
        });

        const sorted_obj = _.sortBy(invoicesData, [
          function (invoice) {
            return Number(invoice?.numFact?.split('-')[1]);
          },
        ]);

        lastInvoice = sorted_obj[sorted_obj.length - 1];

        const arrayOfPromiseApp = [];
        let extractedData = Number(lastInvoice?.numFact?.split('-')[1]);
        for (const el of invoices) {
          if (extractedData) {
            extractedData = extractedData + 1;
          } else {
            extractedData = 1;
          }

          const newnumFact = `${moment(el.dateFact, 'YYYY-MM-DD').format(
            'YYYYMM',
          )}-${extractedData}`;
          arrayOfPromiseApp.push(
            this.addinvoicesFrombatch({ ...el, numFact: newnumFact }),
          );
        }

        const dataInvoices = await Promise.all(arrayOfPromiseApp).then(
          (res) => {
            return _.compact(res);
          },
        );

        this.SocketGateway.sendFromServerToClient('list-cra', 'refetech');

        return dataInvoices;
      } else {
        throw new HttpException(
          `Error: No Invoice Found`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async addInvoicesAndValidateCRA(cra: any[]): Promise<any> {
    try {
      const invoices = await this.collectInvoicesFromcra(cra, true);

      if (!isEmpty(invoices)) {
        let lastInvoice: any = {};

        const invoicesData = await this.InvoiceModule.find({
          numFact: { $regex: /^(?!AV).*/ },
        });

        const sorted_obj = _.sortBy(invoicesData, [
          function (invoice) {
            return Number(invoice?.numFact?.split('-')[1]);
          },
        ]);

        lastInvoice = sorted_obj[sorted_obj.length - 1];

        const arrayOfPromiseApp = [];
        let extractedData = Number(lastInvoice?.numFact?.split('-')[1]);
        for (const el of invoices) {
          if (extractedData) {
            extractedData = extractedData + 1;
          } else {
            extractedData = 1;
          }

          const newnumFact = `${moment(el.dateFact, 'YYYY-MM-DD').format(
            'YYYYMM',
          )}-${extractedData}`;
          arrayOfPromiseApp.push(
            this.addinvoicesFrombatch({ ...el, numFact: newnumFact }),
          );
        }

        const dataInvoices = await Promise.all(arrayOfPromiseApp).then(
          (res) => {
            return _.compact(res);
          },
        );

        this.SocketGateway.sendFromServerToClient('list-cra', 'refetech');

        return dataInvoices;
      } else {
        throw new HttpException(
          `Error: No Invoice Found`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  // End From CRA

  async deleteInvoice(id: string): Promise<any> {
    const invoice = await this.InvoiceModule.findOne({ numFact: id });
    const list = this.InvoiceModule.deleteOne({ numFact: id });
    if (invoice?.dateFact) this.eventEmitter.emit('dashboard.refresh', {
      month: moment(invoice.dateFact, 'YYYY-MM-DD').format('YYYY-MM'),
    });
    return list;
  }

  async findInvoice(): Promise<InvoicesSchema[] | undefined> {
    const Invoices = await this.InvoiceModule.find().populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Invoices;
    }
  }

  async findInvoiceByFilters(
    filter: any,
  ): Promise<InvoicesSchema[] | undefined> {
    const objectFilter = {
      numFact: {
        $regex: `${filter?.month.replace('-', '') ?? ''}.*`,
        $options: 'i',
      },
    };
    if (!_.isEmpty(filter?.and))
      Object.assign(objectFilter, { $and: filter.and });

    const Invoices = await this.InvoiceModule.find(objectFilter).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);

    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      let invoiceFiltred = Invoices.filter(
        (el: any) =>
          el?.list[0]?.description?.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.search?.toLowerCase()) ||
          el.numFact?.toLowerCase().includes(filter?.search?.toLowerCase()),
      );

      if (!_.isEmpty(filter?.affacturage)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) =>
          filter?.affacturage?.includes(
            el.receiver?.affacturage ? 'true' : 'false',
          ),
        );
      }

      if (!_.isEmpty(filter?.factor)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) =>
          filter?.factor?.includes(
            el?.receiver.affacturage ? (el?.factor ? 'true' : 'false') : 'NA',
          ),
        );
      }

      if (!_.isEmpty(filter?.statusDue)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) =>
          filter?.statusDue?.includes(
            moment().isSameOrAfter(moment(el?.duedate, 'YYYY-MM-DD'))
              ? el.statuspay !== 'payed'
                ? 'expiredNP'
                : 'expiredP'
              : el.statuspay !== 'payed'
              ? 'notExpiredNP'
              : 'notExpiredP',
          ),
        );
      }

      if (!_.isEmpty(filter?.sendInvType)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) =>
          !_.isNil(el?.list[0]?.description?.factType)
            ? filter?.sendInvType?.includes(el?.list[0]?.description?.factType)
            : filter?.sendInvType?.includes(el?.receiver?.sendInvType),
        );
      }

      const page = filter?.page ?? 1;
      const perPage = filter?.perPage ?? 0;

      if (perPage > 0) {
        const total = invoiceFiltred.length;
        const start = (page - 1) * perPage;
        const paginatedData = invoiceFiltred.slice(start, start + perPage);
        return { data: paginatedData, total, page, perPage } as any;
      }

      return { data: invoiceFiltred, total: invoiceFiltred.length, page: 1, perPage: 0 } as any;
    }
  }

  async findInvoiceByMonth(month: string): Promise<any[] | undefined> {
    // Même filtre que findInvoiceByFilters (UI) : regex sur numFact
    const objectFilter = {
      numFact: {
        $regex: `${month.replace('-', '') ?? ''}.*`,
        $options: 'i',
      },
    };

    const Invoices = await this.InvoiceModule.find(objectFilter).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);

    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Invoices;
    }
  }

  /**
   * Aggregat MongoDB : calcule les totaux HT/TTC du mois en un seul pipeline
   * sans charger les documents complets en mémoire Node.
   */
  async findInvoiceStatsByMonth(month: string): Promise<{
    total_HT: number;
    total_TTC: number;
    total_TTC_Portage: number;
    total_TTC_Freelance: number;
    total_TTC_CDI: number;
  }> {
    const monthKey = month.replace('-', '');
    const [result] = await this.InvoiceModule.aggregate([
      // Filtre identique à findInvoiceByMonth (numFact)
      { $match: { numFact: { $regex: `${monthKey}`, $options: 'i' } } },

      // Lookup TVA depuis la company (receiver)
      {
        $lookup: {
          from: 'companies',
          localField: 'receiver',
          foreignField: '_id',
          as: '_company',
          pipeline: [{ $project: { tva: 1 } }],
        },
      },
      {
        $addFields: {
          _tva: {
            // $convert avec onError/onNull = 1 gère aussi les strings vides ("")
            $convert: {
              input: { $arrayElemAt: ['$_company.tva', 0] },
              to: 'double',
              onError: 1,
              onNull: 1,
            },
          },
        },
      },

      // Lookup jobStatus depuis le premier item de la liste (description = User ref)
      // $convert vers objectId car description peut être stocké comme string ou ObjectId
      {
        $addFields: {
          _firstDesc: {
            $convert: {
              input: { $arrayElemAt: ['$list.description', 0] },
              to: 'objectId',
              onError: null,
              onNull: null,
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_firstDesc',
          foreignField: '_id',
          as: '_descUser',
          pipeline: [{ $project: { jobStatus: 1 } }],
        },
      },
      {
        $addFields: {
          _jobStatus: { $arrayElemAt: ['$_descUser.jobStatus', 0] },
        },
      },

      // Somme des lignes (qty * price) — list est embedded
      {
        $addFields: {
          _lineSum: {
            $sum: {
              $map: {
                input: { $ifNull: ['$list', []] },
                as: 'item',
                in: {
                  $multiply: [
                    { $convert: { input: '$$item.qty', to: 'double', onError: 0, onNull: 0 } },
                    { $convert: { input: '$$item.price', to: 'double', onError: 0, onNull: 0 } },
                  ],
                },
              },
            },
          },
        },
      },

      // TTC = lineSum + lineSum * tva / 100
      {
        $addFields: {
          _ttc: {
            $add: [
              '$_lineSum',
              { $divide: [{ $multiply: ['$_lineSum', '$_tva'] }, 100] },
            ],
          },
        },
      },

      // Groupement final
      {
        $group: {
          _id: null,
          total_HT: { $sum: { $convert: { input: '$totalamount', to: 'double', onError: 0, onNull: 0 } } },
          total_TTC: { $sum: '$_ttc' },
          total_TTC_Portage: {
            $sum: { $cond: [{ $eq: ['$_jobStatus', 'portage'] }, '$_ttc', 0] },
          },
          total_TTC_Freelance: {
            $sum: { $cond: [{ $eq: ['$_jobStatus', 'freelance'] }, '$_ttc', 0] },
          },
          total_TTC_CDI: {
            $sum: { $cond: [{ $eq: ['$_jobStatus', 'CDI'] }, '$_ttc', 0] },
          },
        },
      },
    ]);

    return result ?? {
      total_HT: 0,
      total_TTC: 0,
      total_TTC_Portage: 0,
      total_TTC_Freelance: 0,
      total_TTC_CDI: 0,
    };
  }

  async findInvoiceByUserId(
    month: string,
  ): Promise<InvoicesSchema[] | undefined> {
    const Invoices = await this.InvoiceModule.find({
      dateFact: month,
    }).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Invoices;
    }
  }
  async findInvoiceByUserIdAndMonth(
    month: string,
    id: string,
  ): Promise<InvoicesSchema[] | undefined> {
    const Invoices = await this.InvoiceModule.find().populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      const InvoiceFiltred: any = Invoices.filter(
        (el: any) =>
          new Types.ObjectId(el?.list[0]?.description?._id).equals(id) &&
          moment(
            el?.numFact
              ?.trim()
              .substring(
                el?.numFact?.trim().search(/\d/),
                4 + el?.numFact?.trim().search(/\d/),
              ) +
              '-' +
              el?.numFact
                ?.trim()
                .substring(
                  el?.numFact?.trim().search(/\d/) + 4,
                  6 + el?.numFact?.trim().search(/\d/),
                ),
            'YYYY-MM',
          ).format('YYYY-MM') === moment(month, 'YYYY-MM').format('YYYY-MM'),
      );

      return InvoiceFiltred;
    }
  }

  async findInvoiceByUserIdAnddateFact(
    month: string,
    id: string,
  ): Promise<InvoicesSchema[] | undefined> {
    const Invoices = await this.InvoiceModule.find({
      numFact: { $regex: /^(?!AV).*/ },
    }).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      const InvoiceFiltred: any = Invoices.filter(
        (el: any) =>
          new Types.ObjectId(el?.list[0]?.description?._id).equals(id) &&
          moment(el.dateFact, 'YYYY-MM-DD').format('YYYY-MM') ===
            moment(month, 'YYYY-MM').format('YYYY-MM'),
      );

      return InvoiceFiltred;
    }
  }

  async findInvoiceById(id: string): Promise<InvoicesSchema | undefined> {
    const Invoices = await this.InvoiceModule.findOne({
      _id: id,
    }).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      throw new HttpException('No Invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Invoices;
    }
  }

  // ─── Helpers marge réelle ─────────────────────────────────────────────────

  /** Extrait YYYY-MM depuis le numéro de facture (ex: "FAC202504...") */
  private numFactToMonth(numFact: string): string {
    const s = numFact?.trim() ?? '';
    const i = s.search(/\d/);
    return i < 0 ? '' : `${s.substring(i, i + 4)}-${s.substring(i + 4, i + 6)}`;
  }

  /**
   * Construit deux Maps pour éviter les O(n×m) dans les boucles utilisateurs.
   * - invoicesByUserId : userId → factures du mois déjà filtrées
   * - compResByUserId  : userId → CompteRes du mois
   */
  private buildLookupMaps(
    allInvoices: any[],
    allCompteRes: any[],
    month: string,
  ): {
    invoicesByUserId: Map<string, any[]>;
    compResByUserId: Map<string, any>;
  } {
    const targetMonth = moment(month, 'YYYY-MM').format('YYYY-MM');

    const invoicesByUserId = new Map<string, any[]>();
    for (const inv of allInvoices) {
      if (this.numFactToMonth(inv?.numFact) !== targetMonth) continue;
      const uid = inv?.list?.[0]?.description?._id?.toString();
      if (!uid) continue;
      if (!invoicesByUserId.has(uid)) invoicesByUserId.set(uid, []);
      invoicesByUserId.get(uid).push(inv);
    }

    const compResByUserId = new Map<string, any>();
    for (const c of allCompteRes) {
      if (c?.month === month) compResByUserId.set(c?.matricule?.toString(), c);
    }

    return { invoicesByUserId, compResByUserId };
  }

  /**
   * Construit le résultat final commun aux 3 types (portage/freelance/CDI) :
   * tri par marge, pourcentage, regroupement par entreprise.
   */
  private buildTypeResult(
    listOfMarges: any[],
    totalMargeBrut: number,
    month: string,
    type: string,
  ): any {
    const Total = _.sumBy(listOfMarges, (o) =>
      isNaN(Number(o?.Marge)) ? 0 : Number(o?.Marge),
    );

    const listOfMargesSorted = _.sortBy(
      listOfMarges.map((el) => ({
        ...el,
        persontage: Total !== 0 ? (Number(el?.Marge) / Total) * 100 : 0,
      })),
      (o) => Number(o?.Marge),
    )
      .reverse()
      .filter((el) => !_.isNaN(el.persontage) && !_.isNil(el.userName));

    const ListMargeCompany = _.sortBy(
      Object.entries(_.groupBy(listOfMarges, 'companyName')).map(
        ([companyName, items]) => ({
          companyName,
          Marge: _.sumBy(items, (o: any) => Number(o.Marge)).toFixed(2),
          month,
        }),
      ),
      (o) => Number(o.Marge),
    )
      .reverse()
      .filter((el) => el.companyName !== 'undefined');

    return {
      month,
      Total: Total.toFixed(2),
      TotalMargeBrut: totalMargeBrut.toFixed(2),
      ListMargeCompany,
      listOfMargesUsers: listOfMargesSorted,
      type,
    };
  }

  // ─── Calcul marge réelle par utilisateur ──────────────────────────────────

  findUsersMarge(user: any, month: string, Invoices: any, CompRes: any): any {
    const InvoiceFiltred: any[] = Array.isArray(Invoices) ? Invoices : [];

    if (isEmpty(InvoiceFiltred)) {
      const errormsg = isEmpty(CompRes) || _.isNil(CompRes)
        ? 'Valid invoice not found and CompRes not found'
        : 'Valid invoice not found';
      return {
        userId: user?._id,
        userName: user?.profileData?.header?.username,
        company: user?.client?._id,
        companyName: user?.client?.name,
        Marge: 0,
        errormsg,
        month,
      };
    }

    const CAInvoiceHT = _.sumBy(InvoiceFiltred, (o: any) => Number(o?.totalamount ?? 0));
    const coutglobal   = Number(CompRes?.cout?.coutglobal ?? 0);
    const soldeCA      = Number(CompRes?.SoldeCA ?? 0);
    const epargne      = Number(CompRes?.provisionEpargn ?? 0);
    const epargneUtil  = Number(CompRes?.provisionUtil ?? 0);
    const tickets      = Number(CompRes?.cout?.ticketscadeaux ?? 0);

    // Agrégat : total des charges/déductions côté portage
    const coutGlobalPortage = coutglobal + tickets + (soldeCA + (epargne - epargneUtil));
    const Marge = CAInvoiceHT - coutGlobalPortage;

    return {
      userId: user?._id,
      userName: InvoiceFiltred[0]?.list?.[0]?.description?.profileData?.header?.username,
      company: InvoiceFiltred[0]?.receiver?._id,
      companyName: InvoiceFiltred[0]?.receiver?.name,
      Marge: Marge.toFixed(2),
      coutGlobalPortage: coutGlobalPortage.toFixed(2),
      detail: {
        coutglobal: coutglobal.toFixed(2),
        ticketscadeaux: tickets.toFixed(2),
        soldeCA: soldeCA.toFixed(2),
        provisionNette: (epargne - epargneUtil).toFixed(2),
      },
      errormsg: '',
      month,
    };
  }

  findUsersMargeFreelance(user: any, month: string, Invoices: any): any {
    const InvoiceFiltred: any[] = Array.isArray(Invoices) ? Invoices : [];

    if (isEmpty(InvoiceFiltred)) {
      return {
        userId: user?._id,
        userName: user?.profileData?.header?.username,
        company: user?.client?._id,
        companyName: user?.client?.name,
        Marge: 0,
        errormsg: 'Valid invoice not found',
        month,
      };
    }

    const CAInvoiceHTSale = _.sumBy(InvoiceFiltred, (o: any) => Number(o?.totalamount ?? 0));

    const billableLines = InvoiceFiltred.flatMap((inv) =>
      (inv?.list ?? []).filter((l: any) => l.unit !== 'HNO' && l.unit !== 'NDF'),
    );
    const CAInvoiceHTBuy = _.sumBy(billableLines, (o: any) =>
      Number(o?.qty) * (o?.totalamount < 0 ? -1 : 1) * Number(user?.purchasingTJM ?? 0),
    );

    const Marge = CAInvoiceHTSale - CAInvoiceHTBuy;

    return {
      userId: user?._id,
      userName: InvoiceFiltred[0]?.list?.[0]?.description?.profileData?.header?.username,
      company: InvoiceFiltred[0]?.receiver?._id,
      companyName: InvoiceFiltred[0]?.receiver?.name,
      CAInvoiceHTSale,
      CAInvoiceHTBuy,
      Marge: Marge.toFixed(2),
      errormsg: '',
      month,
      purchasingTJM: user?.purchasingTJM,
    };
  }

  findUsersMargeCDI(user: any, month: string, Invoices: any, CompRes: any): any {
    const InvoiceFiltred: any[] = Array.isArray(Invoices) ? Invoices : [];

    if (isEmpty(InvoiceFiltred)) {
      return {
        userId: user?._id,
        userName: user?.profileData?.header?.username,
        company: user?.client?._id,
        companyName: user?.client?.name,
        Marge: 0,
        CAInvoiceHTSale: 0,
        coutGoubal: 0,
        errormsg: 'Valid invoice not found',
        month,
      };
    }

    const CAInvoiceHTSale = _.sumBy(InvoiceFiltred, (o: any) => Number(o?.totalamount ?? 0));
    const coutGoubal = Number(CompRes?.cout?.coutglobal ?? 0);
    const Marge = CAInvoiceHTSale - coutGoubal;

    return {
      userId: user?._id,
      userName: InvoiceFiltred[0]?.list?.[0]?.description?.profileData?.header?.username,
      company: InvoiceFiltred[0]?.receiver?._id,
      companyName: InvoiceFiltred[0]?.receiver?.name,
      CAInvoiceHTSale,
      coutGoubal,
      Marge: Marge.toFixed(2),
      errormsg: '',
      month,
    };
  }

  async findUserInvoices(id: string): Promise<any | undefined> {
    const Invoices = await this.InvoiceModule.find().populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);
    if (!Invoices) {
      return { invoices: [] };
    } else {
      const InvoiceFiltred: any = Invoices.filter((el: any) =>
        new Types.ObjectId(el?.list[0]?.description?._id).equals(id),
      );

      let CAInvoiceHTBuy = 0;

      InvoiceFiltred.forEach((i: any) => {
        CAInvoiceHTBuy =
          CAInvoiceHTBuy +
          _.sumBy(
            i?.list?.filter(
              (el: any) => el.unit !== 'HNO' && el.unit !== 'NDF',
            ),
            function (o: any) {
              return (
                Number(o?.qty) *
                Number(i?.list[0]?.description?.purchasingTJM ?? 0)
              );
            },
          );
      });

      return {
        InvoiceFiltred,
        CAInvoiceHTBuy,
      };
    }
  }

  findUserCompanyMarge(
    month: string,
    UserList: any[],
    type: string,
    AllInvoices: any[],
    AllCompteRes: any[],
  ): any {
    if (!_.isEmpty(UserList)) {
      if (type === 'portage') {
        const margeArray = UserList.map((el: any) => {
          return this.findUsersMarge(
            el,
            month,
            AllInvoices,
            AllCompteRes.find(
              (compt) =>
                new Types.ObjectId(compt.matricule).equals(
                  new Types.ObjectId(el?._id),
                ) && compt?.month === month,
            ),
          );
        });

        const listOfMarges = _.compact(margeArray);
        const Total = _.sumBy(listOfMarges, function (o) {
          return Number(o.Marge);
        });

        let listOfMargesSorted = listOfMarges.map((el) => ({
          ...el,
          persontage: (el.Marge / Total) * 100,
        }));

        listOfMargesSorted = _.sortBy(listOfMargesSorted, function (o) {
          return Number(o.Marge);
        }).reverse();

        //listOfMargesSorted = _.slice(listOfMargesSorted, 0, 10);

        const ListMargeByComany = _.groupBy(listOfMarges, 'companyName');

        let ListMargeCompany = [];
        Object.values(ListMargeByComany).forEach((el: any, i) => {
          ListMargeCompany.push({
            companyName: Object.keys(ListMargeByComany)[i],
            Marge: _.sumBy(el, function (o: any) {
              return Number(o.Marge);
            }).toFixed(2),
            month,
          });
        });

        ListMargeCompany = _.sortBy(ListMargeCompany, function (o) {
          return Number(o.Marge);
        }).reverse();

        //ListMargeCompany = _.slice(ListMargeCompany, 0, 10);

        return {
          month,
          Total: Total.toFixed(2),
          ListMargeCompany: ListMargeCompany.filter(
            (el) => el.companyName !== 'undefined',
          ),
          listOfMargesUsers: listOfMargesSorted.filter(
            (el) => !_.isNaN(el.persontage),
          ),
          type,
        };
      } else if (type === 'freelance') {
        const arrayMarge = UserList.map((el: any) => {
          return this.findUsersMargeFreelance(el, month, AllInvoices);
        });

        const listOfMarges = _.compact(arrayMarge);
        const Total = _.sumBy(listOfMarges, function (o) {
          return Number(o.Marge);
        });

        let listOfMargesSorted = listOfMarges.map((el) => ({
          ...el,
          persontage: (el.Marge / Total) * 100,
        }));

        listOfMargesSorted = _.sortBy(listOfMargesSorted, function (o) {
          return Number(o.Marge);
        }).reverse();

        // listOfMargesSorted = _.slice(listOfMargesSorted, 0, 10);

        const ListMargeByComany = _.groupBy(listOfMarges, 'companyName');

        let ListMargeCompany = [];
        Object.values(ListMargeByComany).forEach((el: any, i) => {
          ListMargeCompany.push({
            companyName: Object.keys(ListMargeByComany)[i],
            Marge: _.sumBy(el, function (o: any) {
              return Number(o.Marge);
            }).toFixed(2),
            month,
          });
        });

        ListMargeCompany = _.sortBy(ListMargeCompany, function (o) {
          return Number(o.Marge);
        }).reverse();

        // ListMargeCompany = _.slice(ListMargeCompany, 0, 10);

        return {
          month,
          Total: Total.toFixed(2),
          ListMargeCompany: ListMargeCompany.filter(
            (el) => el.companyName !== 'undefined',
          ),
          listOfMargesUsers: listOfMargesSorted.filter(
            (el) => !_.isNaN(el.persontage) && !_.isNil(el.userName),
          ),
          type,
        };
      } else if (type === 'CDI') {
        const arrayMarge = UserList.map((el: any) => {
          return this.findUsersMargeCDI(
            el,
            month,
            AllInvoices,
            AllCompteRes.find(
              (compt) =>
                new Types.ObjectId(compt.matricule).equals(
                  new Types.ObjectId(el?._id),
                ) && compt.month === month,
            ),
          );
        });

        const listOfMarges = _.compact(arrayMarge);
        const Total = _.sumBy(listOfMarges, function (o) {
          return Number(o.Marge);
        });

        let listOfMargesSorted = listOfMarges.map((el) => ({
          ...el,
          persontage: (el.Marge / Total) * 100,
        }));

        listOfMargesSorted = _.sortBy(listOfMargesSorted, function (o) {
          return Number(o.Marge);
        }).reverse();

        // listOfMargesSorted = _.slice(listOfMargesSorted, 0, 10);

        const ListMargeByComany = _.groupBy(listOfMarges, 'companyName');

        let ListMargeCompany = [];
        Object.values(ListMargeByComany).forEach((el: any, i) => {
          ListMargeCompany.push({
            companyName: Object.keys(ListMargeByComany)[i],
            Marge: _.sumBy(el, function (o: any) {
              return Number(o.Marge);
            }).toFixed(2),
            month,
          });
        });

        ListMargeCompany = _.sortBy(ListMargeCompany, function (o) {
          return Number(o.Marge);
        }).reverse();

        // ListMargeCompany = _.slice(ListMargeCompany, 0, 10);

        return {
          month,
          Total: Total.toFixed(2),
          ListMargeCompany: ListMargeCompany.filter(
            (el) => el.companyName !== 'undefined',
          ),
          listOfMargesUsers: listOfMargesSorted.filter(
            (el) => !_.isNaN(el.persontage) && !_.isNil(el.userName),
          ),
          type,
        };
      }
    } else {
      return {
        month,
        Total: 0,
        ListMargeCompany: null,
        listOfMargesUsers: null,
        type,
      };
    }
  }

  async findUserCompanyMargePromise(
    month: string,
    type: string,
    _preloadedCRAs?: any[],
    _preloadedVpConfigs?: any[],
    _preloadedInvoices?: any[],
    _preloadedCompteRes?: any[],
  ): Promise<any> {
    const UserList = await this.userService.findUsersByType(type);

    const AllCompteRes = _preloadedCompteRes ?? await this.compteResService.getCompteResByMonth(month).catch(() => []);
    const AllInvoices = _preloadedInvoices ?? await this.InvoiceModule.find({
      dateFact: { $regex: `^${month}` },
    }).populate([
      { path: 'receiver', select: 'name tva' },
      { path: 'list', populate: [{ path: 'description', model: 'User', select: '_id jobStatus jobType factTJM purchasingTJM profileData client' }] },
    ]).lean();

    const AllCRAs = _preloadedCRAs ?? await this.CRAService.findAllCRAByMonth(month).catch(() => []);
    const AllVpConfigs = _preloadedVpConfigs ?? (type === 'portage'
      ? await this.vpConfigService.findvariableDePaieConfig().catch(() => [])
      : []);

    const getCRA = (userId: string) =>
      (AllCRAs as any[]).find((c: any) =>
        new Types.ObjectId(c?.userId?._id ?? c?.userId).equals(new Types.ObjectId(userId)) &&
        c?.status === 'validated',
      );
    const getVpConfig = (userId: string) =>
      (AllVpConfigs as any[]).find((v: any) =>
        new Types.ObjectId(v?.user?._id ?? v?.user).equals(new Types.ObjectId(userId)),
      );
    const getCompResBrut = (userId: string) =>
      AllCompteRes.find((c: any) =>
        new Types.ObjectId(c?.matricule).equals(new Types.ObjectId(userId)) && c?.month === month,
      );

    if (_.isEmpty(UserList)) {
      return { month, Total: 0, TotalMargeBrut: '0', ListMargeCompany: null, listOfMargesUsers: null, type };
    }

    // Pré-indexation O(n+m) — évite les .find()/.filter() imbriqués par user
    const { invoicesByUserId, compResByUserId } = this.buildLookupMaps(AllInvoices, AllCompteRes, month);

    if (type === 'portage') {
      const listOfMarges = _.compact(
        (UserList as any[]).map((u) =>
          this.findUsersMarge(u, month, invoicesByUserId.get(u._id.toString()) ?? [], compResByUserId.get(u._id.toString())),
        ),
      );
      const margeBrut = (UserList as any[]).map((u) =>
        this.findUsersMargeBrutPortage(u, month, getCRA(u._id), getVpConfig(u._id)),
      );
      const totalBrut = _.sumBy(margeBrut, (o: any) => isNaN(Number(o.MargeBrut)) ? 0 : Number(o.MargeBrut));
      return this.buildTypeResult(listOfMarges, totalBrut, month, type);

    } else if (type === 'freelance') {
      const listOfMarges = _.compact(
        (UserList as any[]).map((u) =>
          this.findUsersMargeFreelance(u, month, invoicesByUserId.get(u._id.toString()) ?? []),
        ),
      );
      const margeBrut = (UserList as any[]).map((u) =>
        this.findUsersMargeBrutFreelance(u, month, getCRA(u._id)),
      );
      const totalBrut = _.sumBy(margeBrut, (o: any) => isNaN(Number(o.MargeBrut)) ? 0 : Number(o.MargeBrut));
      return this.buildTypeResult(listOfMarges, totalBrut, month, type);

    } else if (type === 'CDI') {
      const listOfMarges = _.compact(
        (UserList as any[]).map((u) =>
          this.findUsersMargeCDI(u, month, invoicesByUserId.get(u._id.toString()) ?? [], compResByUserId.get(u._id.toString())),
        ),
      );
      const margeBrut = (UserList as any[]).map((u) =>
        this.findUsersMargeBrutCDI(u, month, getCRA(u._id), getCompResBrut(u._id)),
      );
      const totalBrut = _.sumBy(margeBrut, (o: any) => isNaN(Number(o.MargeBrut)) ? 0 : Number(o.MargeBrut));
      return this.buildTypeResult(listOfMarges, totalBrut, month, type);
    }
  }

  // ─── Marge Brut helpers ───────────────────────────────────────────────────

  private calcNbDaysFromCRA(cra: any, month: string): number {
    if (!cra) return 0;
    const startOfMonth = moment(month, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
    const endOfMonth = moment(month, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');
    let nbDays = 0;
    (cra?.listOfActivity ?? [])
      .filter((ev: any) =>
        ev.extendedProps?.categorie === 'travail' &&
        !_.lowerCase(ev.extendedProps?.activity).includes('astreinte') &&
        !_.lowerCase(ev.extendedProps?.activity).includes('hno') &&
        moment(ev.start, 'YYYY-MM-DD').isSameOrAfter(startOfMonth) &&
        moment(ev.end, 'YYYY-MM-DD').isSameOrBefore(endOfMonth),
      )
      .forEach((ev: any) => {
        const diff = moment(ev.end, 'YYYY-MM-DD').diff(moment(ev.start, 'YYYY-MM-DD'), 'days');
        nbDays += diff === 0 ? Number(ev.extendedProps.nb) : diff * Number(ev.extendedProps.nb);
      });
    return nbDays;
  }

  findUsersMargeBrutPortage(user: any, month: string, cra: any, vpConfig: any): any {
    const factTJM = Number(user?.factTJM ?? 0);
    const tjmConsultant = Number(user?.profileData?.TJM ?? 0);
    const fraisGestionPct = Number(vpConfig?.fraisGestion?.value ?? 0);
    const nbDays = this.calcNbDaysFromCRA(cra, month);

    const margeBrut = (factTJM - tjmConsultant) * nbDays + tjmConsultant * nbDays * (fraisGestionPct / 100);

    return {
      userId: user?._id,
      userName: user?.profileData?.header?.username,
      company: user?.client?._id,
      companyName: user?.client?.name,
      MargeBrut: isNaN(margeBrut) ? 0 : Number(margeBrut.toFixed(2)),
      month,
      nbDays,
      factTJM,
      tjmConsultant,
      fraisGestionPct,
    };
  }

  findUsersMargeBrutFreelance(user: any, month: string, cra: any): any {
    const factTJM = Number(user?.factTJM ?? 0);
    const purchasingTJM = Number(user?.purchasingTJM ?? 0);
    const nbDays = this.calcNbDaysFromCRA(cra, month);

    const margeBrut = (factTJM - purchasingTJM) * nbDays;

    return {
      userId: user?._id,
      userName: user?.profileData?.header?.username,
      company: user?.client?._id,
      companyName: user?.client?.name,
      MargeBrut: isNaN(margeBrut) ? 0 : Number(margeBrut.toFixed(2)),
      month,
      nbDays,
      factTJM,
      purchasingTJM,
    };
  }

  findUsersMargeBrutCDI(user: any, month: string, cra: any, compRes: any): any {
    const factTJM = Number(user?.factTJM ?? 0);
    const coutglobal = Number(compRes?.cout?.coutglobal ?? 0);
    const nbDays = this.calcNbDaysFromCRA(cra, month);

    const margeBrut = (factTJM * nbDays) - coutglobal;

    return {
      userId: user?._id,
      userName: user?.profileData?.header?.username,
      company: user?.client?._id,
      companyName: user?.client?.name,
      MargeBrut: isNaN(margeBrut) ? 0 : Number(margeBrut.toFixed(2)),
      month,
      nbDays,
      factTJM,
      coutglobal,
    };
  }

  async findUserCompanyMargeBrut(month: string): Promise<number> {
    const [portageUsers, freelanceUsers, cdiUsers, AllCompteRes, AllCRAs, AllVpConfigs] =
      await Promise.all([
        this.userService.findUsersByType('portage'),
        this.userService.findUsersByType('freelance'),
        this.userService.findUsersByType('CDI'),
        this.compteResService.getAllCompteRes(),
        this.CRAService.findAllCRAByMonth(month).catch(() => []),
        this.vpConfigService.findvariableDePaieConfig().catch(() => []),
      ]);

    const getCRA = (userId: string) =>
      (AllCRAs as any[]).find(
        (c: any) => new Types.ObjectId(c?.userId?._id ?? c?.userId).equals(new Types.ObjectId(userId)) && c?.status === 'validated',
      );

    const getVpConfig = (userId: string) =>
      (AllVpConfigs as any[]).find((v: any) =>
        new Types.ObjectId(v?.user?._id ?? v?.user).equals(new Types.ObjectId(userId)),
      );

    const getCompRes = (userId: string) =>
      AllCompteRes.find(
        (c: any) => new Types.ObjectId(c?.matricule).equals(new Types.ObjectId(userId)) && c?.month === month,
      );

    const portageMarges = (portageUsers as any[]).map((u: any) =>
      this.findUsersMargeBrutPortage(u, month, getCRA(u._id), getVpConfig(u._id)),
    );
    const freelanceMarges = (freelanceUsers as any[]).map((u: any) =>
      this.findUsersMargeBrutFreelance(u, month, getCRA(u._id)),
    );
    const cdiMarges = (cdiUsers as any[]).map((u: any) =>
      this.findUsersMargeBrutCDI(u, month, getCRA(u._id), getCompRes(u._id)),
    );

    const allMarges = [...portageMarges, ...freelanceMarges, ...cdiMarges];
    return _.sumBy(allMarges, (o: any) => isNaN(Number(o.MargeBrut)) ? 0 : Number(o.MargeBrut));
  }

  async findUserCompanyMargeBrutDetail(month: string): Promise<any> {
    const [portageUsers, freelanceUsers, cdiUsers, AllCompteRes, AllCRAs, AllVpConfigs] =
      await Promise.all([
        this.userService.findUsersByType('portage'),
        this.userService.findUsersByType('freelance'),
        this.userService.findUsersByType('CDI'),
        this.compteResService.getAllCompteRes(),
        this.CRAService.findAllCRAByMonth(month).catch(() => []),
        this.vpConfigService.findvariableDePaieConfig().catch(() => []),
      ]);

    const getCRA = (userId: string) =>
      (AllCRAs as any[]).find(
        (c: any) => new Types.ObjectId(c?.userId?._id ?? c?.userId).equals(new Types.ObjectId(userId)) && c?.status === 'validated',
      );

    const getVpConfig = (userId: string) =>
      (AllVpConfigs as any[]).find((v: any) =>
        new Types.ObjectId(v?.user?._id ?? v?.user).equals(new Types.ObjectId(userId)),
      );

    const getCompRes = (userId: string) =>
      AllCompteRes.find(
        (c: any) => new Types.ObjectId(c?.matricule).equals(new Types.ObjectId(userId)) && c?.month === month,
      );

    const portageMarges = (portageUsers as any[]).map((u: any) => {
      const cra = getCRA(u._id);
      const vpConfig = getVpConfig(u._id);
      const result = this.findUsersMargeBrutPortage(u, month, cra, vpConfig);
      return { ...result, type: 'portage', craStatus: cra?.status ?? 'none', craFound: !!cra };
    });

    const freelanceMarges = (freelanceUsers as any[]).map((u: any) => {
      const cra = getCRA(u._id);
      const result = this.findUsersMargeBrutFreelance(u, month, cra);
      return { ...result, type: 'freelance', craStatus: cra?.status ?? 'none', craFound: !!cra };
    });

    const cdiMarges = (cdiUsers as any[]).map((u: any) => {
      const cra = getCRA(u._id);
      const compRes = getCompRes(u._id);
      const result = this.findUsersMargeBrutCDI(u, month, cra, compRes);
      return { ...result, type: 'CDI', craStatus: cra?.status ?? 'none', craFound: !!cra, compResFound: !!compRes };
    });

    const allMarges = [...portageMarges, ...freelanceMarges, ...cdiMarges];
    const total = _.sumBy(allMarges, (o: any) => isNaN(Number(o.MargeBrut)) ? 0 : Number(o.MargeBrut));

    return {
      month,
      total_Marge_Brut: Number(total.toFixed(2)),
      breakdown: allMarges,
      summary: {
        portage: { count: portageMarges.length, total: _.sumBy(portageMarges, (o) => Number(o.MargeBrut)) },
        freelance: { count: freelanceMarges.length, total: _.sumBy(freelanceMarges, (o) => Number(o.MargeBrut)) },
        CDI: { count: cdiMarges.length, total: _.sumBy(cdiMarges, (o) => Number(o.MargeBrut)) },
      },
    };
  }

  // ─── End Marge Brut helpers ───────────────────────────────────────────────

  async findUserCompanyMargeDE(year: string): Promise<any | undefined> {
    const AllInvoices = await this.InvoiceModule.find({
      $or: [
        {
          status: 'valid',
        },
        {
          status: { $regex: 'avoir.*', $options: 'i' },
        },
      ],
    }).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);

    const TotalCa = _.sumBy(AllInvoices, function (o: any) {
      return Number(o.totalamount);
    }).toFixed(2);

    const arrayMarge: any = await this.DashService.findDashByYear({
      month: `${year}-`,
      type: '',
    });

    const margesList = arrayMarge.map((el) =>
      el.listOfMargesUsers.map((el) => el),
    );

    const margesUser = [];
    margesList.forEach((el) => {
      el.forEach((elm) => {
        margesUser.push(elm);
      });
    });

    const TotalMargeFree = _.sumBy(margesUser, function (o: any) {
      return Number(o.Marge);
    });

    return {
      listOfMarges: margesUser,
      TotalCa,
      TotalMargeFree,
      Invoices: AllInvoices,
    };
  }

  findUsersInvoices(user: any, Invoices: any): any {
    const invoiceFiltred: any = Invoices.filter((el: any) =>
      new Types.ObjectId(el?.list[0]?.description?._id).equals(user?._id),
    );

    return {
      user,
      invoiceByUser: isEmpty(invoiceFiltred) ? null : invoiceFiltred[0],
    };
  }

  async findInvoiceStatus(filter: any): Promise<any[] | undefined> {
    const invoices = await this.InvoiceModule.find({
      numFact: {
        $regex: `${filter?.month.replace('-', '') ?? ''}.*`,
        $options: 'i',
      },
    }).populate([
      {
        path: 'receiver',
      },
      {
        path: 'list',
        populate: [
          {
            path: 'description',
            model: 'User',
          },
        ],
      },
    ]);

    if (!invoices) {
      throw new HttpException('No invoices is Found ', HttpStatus.NOT_FOUND);
    } else {
      const usersData = await this.userService.findUsersMembers();

      let users = usersData.filter((user: any) => {
        if (
          (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
          moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
            moment(filter?.month, 'YYYY-MM'),
            'month',
          )
        ) {
          return true;
        } else {
          if (
            moment(filter?.month, 'YYYY-MM').isAfter(
              moment(user?.dateOfEnd, 'YYYY-MM-DD'),
              'month',
            ) ||
            moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
              moment(filter?.month, 'YYYY-MM'),
              'month',
            )
          ) {
            return false;
          } else return true;
        }
      });

      if (!isEmpty(filter?.company)) {
        users = users.filter((el: any) =>
          filter?.company?.includes(el?.client?.name),
        );
      }

      if (!_.isEmpty(filter?.affacturage)) {
        users = users.filter((el: any) =>
          filter?.affacturage?.includes(
            el?.client?.affacturage ? 'true' : 'false',
          ),
        );
      }

      if (!isEmpty(filter?.sendInvType)) {
        users = users.filter((el: any) =>
          filter?.sendInvType.includes(el?.client?.sendInvType),
        );
      }

      if (!isEmpty(filter?.searchTerm)) {
        users = users.filter((user: any) =>
          user.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.searchTerm?.toLowerCase()),
        );
      }

      if (users) {
        let result = [];
        const arrayOfPromise = [];
        for (const el of users) {
          arrayOfPromise.push(this.findUsersInvoices(el, invoices));
        }

        await Promise.all(arrayOfPromise)
          .then((res) => {
            result = _.compact(res);

            if (!isEmpty(filter?.status)) {
              result = result.filter((el: any) =>
                filter?.status.includes(
                  !_.isNil(el?.invoiceByUser)
                    ? el?.invoiceByUser?.status
                    : 'not Found',
                ),
              );
            }

            if (!isEmpty(filter?.sentVal)) {
              result = result.filter((el: any) =>
                filter?.sentVal.includes(el?.invoiceByUser?.statussent),
              );
            }

            if (!isEmpty(filter?.payVal)) {
              result = result.filter((el: any) =>
                filter?.payVal.includes(el?.invoiceByUser?.statuspay),
              );
            }

            if (!_.isEmpty(filter?.factorVal)) {
              result = result.filter((el: any) =>
                filter?.factorVal?.includes(
                  el?.invoiceByUser?.factor ? 'true' : 'false',
                ),
              );
            }

            if (!_.isEmpty(filter?.statusDue)) {
              result = result.filter((el: any) =>
                filter?.statusDue?.includes(
                  moment().isSameOrAfter(
                    moment(el?.invoiceByUser?.duedate, 'YYYY-MM-DD'),
                  )
                    ? el?.invoiceByUser?.statuspay !== 'payed'
                      ? 'expiredNP'
                      : 'expiredP'
                    : el?.invoiceByUser?.statuspay !== 'payed'
                    ? 'notExpiredNP'
                    : 'notExpiredP',
                ),
              );
            }

            return result;
          })
          .catch((err) => {});
        return result;
      }
    }
  }

  async findUserCompanyMargePromiseAddinDash(type: string): Promise<any> {
    const AllInvoices = await this.InvoiceModule.find({});
    if (AllInvoices) {
      const monthsInvoices = AllInvoices.map((el) =>
        moment(
          el?.numFact
            ?.trim()
            .substring(
              el?.numFact?.trim().search(/\d/),
              4 + el?.numFact?.trim().search(/\d/),
            ) +
            '-' +
            el?.numFact
              ?.trim()
              .substring(
                el?.numFact?.trim().search(/\d/) + 4,
                6 + el?.numFact?.trim().search(/\d/),
              ),
          'YYYY-MM',
        ).format('YYYY-MM'),
      );

      const months = _.uniq(monthsInvoices);
      const arrayOfPromiseToNafication = [];
      let resulta = [];
      for (const el of months) {
        arrayOfPromiseToNafication.push(
          this.findUserCompanyMargePromise(el, type),
        );
      }

      await Promise.all(arrayOfPromiseToNafication)
        .then((res: any) => {
          resulta = _.compact(res);
        });

      const arrayOfPromiseToDash = [];
      for (const el of resulta) {
        arrayOfPromiseToDash.push(this.DashService.addDash(el));
      }

      await Promise.all(arrayOfPromiseToDash);

      return resulta;
    }
  }

  async findUserCompanyMargeAddinDashByMonth(month: string): Promise<any> {
    // Pré-charger les données partagées une seule fois
    const [AllCRAs, AllVpConfigs, AllInvoices, AllCompteRes] = await Promise.all([
      this.CRAService.findAllCRAByMonth(month).catch(() => []),
      this.vpConfigService.findvariableDePaieConfigLean().catch(() => []),
      this.InvoiceModule.find({
        dateFact: { $regex: `^${month}` },
      }).populate([
        { path: 'receiver', select: 'name tva' },
        { path: 'list', populate: [{ path: 'description', model: 'User', select: '_id jobStatus jobType factTJM purchasingTJM profileData client' }] },
      ]).lean().catch(() => []),
      this.compteResService.getCompteResByMonth(month).catch(() => []),
    ]);

    // Calcul des 3 types en parallèle avec les données partagées
    const [dashDataPortage, dashDataCDI, dashDataFreelance]: any[] = await Promise.all([
      this.findUserCompanyMargePromise(month, 'portage', AllCRAs, AllVpConfigs, AllInvoices as any, AllCompteRes),
      this.findUserCompanyMargePromise(month, 'CDI', AllCRAs, [], AllInvoices as any, AllCompteRes),
      this.findUserCompanyMargePromise(month, 'freelance', AllCRAs, [], AllInvoices as any, AllCompteRes),
    ]);

    // Persistance en parallèle
    await Promise.all([
      this.DashService.addDash(dashDataPortage),
      this.DashService.addDash(dashDataCDI),
      this.DashService.addDash(dashDataFreelance),
    ]);

    return dashDataFreelance;
  }

  async findUserCompanyMargePromiseAddinDashAll(): Promise<any> {
    try {
      await this.findUserCompanyMargePromiseAddinDash('portage');
      await this.findUserCompanyMargePromiseAddinDash('CDI');
      await this.findUserCompanyMargePromiseAddinDash('freelance');
      return 'Done';
    } catch (err) {
      return err;
    }
  }

  async startCroneInvoive() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`00 00 * * *`, async () => {
      const month = moment().format('YYYY-MM');
      await this.findUserCompanyMargeAddinDashByMonth(month);

      this.logger.verbose(
        `**************************************************************************************************************`,
      );

      this.logger.verbose(
        `RUNING CRONJOB INVOICE DASH SERVICE==== > ${moment().format(
          'YYYY-MM-DD',
        )}`,
      );
    });

    this.schedulerRegistry.addCronJob('DailyDashInvoiceUpdate', job);
    job.start();
  }
}
