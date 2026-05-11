import { Injectable } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { paymentDTO } from './dtos/paymentDto';
import { Payment, PaymentDocument } from './payment.schema';
import * as moment from 'moment';
import { CagnotteDocument } from 'src/cagnotte/cagnotte.schema';
import { InvoiceDocument } from 'src/invoice/Invoice.schema';
import * as _ from 'lodash';
import { NotificationService } from '../notification/notification.service';
import { Kafka, Producer, ProducerRecord } from 'kafkajs';
import { ExtarctionDocument } from 'src/Extraction/extarction.schema';
@Injectable()
export class PaymentService {
  constructor(
    @InjectModel('Payment')
    private readonly PaymentModule: Model<PaymentDocument>,
    @InjectModel('Cagnotte')
    private readonly CagnotteModule: Model<CagnotteDocument>,
    @InjectModel('Extarction')
    private readonly ExtarctionModule: Model<ExtarctionDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  private readonly kafka = new Kafka({
    brokers: ['localhost:9092'],
  });
  private readonly producer: Producer = this.kafka.producer();

  async onModuleInit() {
    // try {
    //   await this.producer.connect();
    // } catch (error) {
    //   console.error(`Error Kafka: ${error}`);
    // }
  }

  async produceInvoice(newpay: any) {
    // try {
    //   await this.producer.send({
    //     topic: 'invoice',
    //     messages: [{ key: String(newpay.receiver), value: JSON.stringify(newpay) }],
    //   });
    // } catch (error) {
    //   console.error(`Error Kafka: ${error}`);
    // }
  }

  async addpayment(paymentDTO: paymentDTO): Promise<any> {
    try {
      const newPay = await this.PaymentModule.create(paymentDTO);
      newPay.save();

      const notifMember = {
        avatarIcon: 'DollarSign',
        color: 'light-info',
        type: 'Payment',
        link: ``,
        avatarContent: '',
        img: '',
        title: 'New Payment Request ' + paymentDTO.paymentAmount,
        subtitle: 'Payment request to Validated',
      };
      //await this.notificationService.addNotif(paymentDTO?.payer, notifMember);

      const cagnotteToUpdate = await this.CagnotteModule.findOne({
        userId: newPay.receiver,
        month: String(
          moment(newPay.createdDate, 'YYYY-MM-DD').format('YYYY-MM'),
        ),
      });

      await this.CagnotteModule.updateOne(
        { _id: cagnotteToUpdate._id },
        {
          $set: {
            paymentStatus: 'pending',
          },
        },
      );

      return newPay;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updatepayment(id: string, paymentDTO: paymentDTO): Promise<any> {
    const pay = await this.PaymentModule.findById(id);

    if (pay) {
      await this.PaymentModule.findByIdAndUpdate(pay._id, {
        payer: paymentDTO.payer || pay.payer,
        receiver: paymentDTO.receiver || pay.receiver,
        paymentStatus: paymentDTO.paymentStatus || pay.paymentStatus,
        createdDate: paymentDTO.createdDate || pay.createdDate,
        description: paymentDTO.description || pay.description,
        statusDate: paymentDTO.statusDate || pay.statusDate,
        paymentAmount: paymentDTO.paymentAmount || pay.paymentAmount,
        invoice: paymentDTO.invoice || pay.invoice,
        updatedBy: paymentDTO.updatedBy || pay.updatedBy,
      });

      return pay;
    } else {
      throw new HttpException('Payment Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updatepaymentStatus(
    id: string,
    status: string,
    updatedBy: string,
    desc: string,
  ): Promise<any> {
    const pay = await this.PaymentModule.findById(id);

    if (pay) {
      await this.PaymentModule.findByIdAndUpdate(pay._id, {
        payer: updatedBy || pay.payer,
        paymentStatus:
          status === 'valid' ? 'Extracted' : status || pay.paymentStatus,
        description: desc || pay.description,
        statusDate: String(moment().format('YYYY-MM-DD')) || pay.statusDate,
        updatedBy: updatedBy || pay.updatedBy,
      });

      const cagnotteToUpdate = await this.CagnotteModule.findOne({
        userId: pay.receiver,
        month: String(moment(pay.createdDate, 'YYYY-MM-DD').format('YYYY-MM')),
      });

      if (status === 'valid') {
        const newpay = await this.PaymentModule.findById(id);
        //update cang
        await this.CagnotteModule.updateOne(
          { _id: cagnotteToUpdate._id },
          {
            $set: {
              extracted: String(
                Number(cagnotteToUpdate.extracted) + Number(pay.paymentAmount),
              ),
              paymentStatus: status,
            },
          },
        );
        this.ExtarctionModule.create({
          user: pay.receiver,
          status: 'Extracted',
          date: String(
            moment(pay.createdDate, 'YYYY-MM-DD').format('YYYY-MM-DD'),
          ),
          amount: pay.paymentAmount,
        });
      } else {
        await this.CagnotteModule.updateOne(
          { _id: cagnotteToUpdate._id },
          {
            $set: {
              paymentStatus: status,
            },
          },
        );

        this.ExtarctionModule.create({
          user: pay.receiver,
          status: 'Rejected',
          date: String(
            moment(pay.createdDate, 'YYYY-MM-DD').format('YYYY-MM-DD'),
          ),
          amount: pay.paymentAmount,
        });

        const notifMember = {
          avatarIcon: 'DollarSign',
          color: 'light-danger',
          type: 'Payment',
          link: ``,
          avatarContent: '',
          img: '',
          title: 'New Payment rejected',
          subtitle: 'Rejection Cause ' + desc,
        };

        await this.notificationService.addNotif(pay.receiver, notifMember);
      }

      return pay;
    } else {
      throw new HttpException('Payment Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async findpayment(id: string): Promise<Payment | undefined> {
    const payment = await this.PaymentModule.findById(id).populate([
      {
        path: 'payer',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'receiver',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'updatedBy',
        model: 'User',
        select: 'profileData',
      },
    ]);
    if (!payment) {
      throw new HttpException('payment Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return payment;
    }
  }

  async findMypayments(id: string): Promise<Payment[] | undefined> {
    const payment = await this.PaymentModule.find({ receiver: id }).populate([
      {
        path: 'payer',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'receiver',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'updatedBy',
        model: 'User',
        select: 'profileData',
      },
    ]);
    if (!payment) {
      throw new HttpException('payment Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return payment;
    }
  }

  async findpayments(): Promise<Payment[] | undefined> {
    const payments = await this.PaymentModule.find().populate([
      {
        path: 'payer',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'receiver',
        model: 'User',
        select: 'profileData',
      },
      {
        path: 'updatedBy',
        model: 'User',
        select: 'profileData',
      },
    ]);

    if (!payments) {
      throw new HttpException('No payments is Found ', HttpStatus.NOT_FOUND);
    } else {
      return payments;
    }
  }

  async deletepayment(id: string): Promise<Payment | undefined> {
    const payment = await this.PaymentModule.findOneAndDelete({ _id: id });
    if (!payment) {
      throw new HttpException('payment Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return payment;
    }
  }
}
