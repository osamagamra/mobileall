import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isEmpty, isNaN, isNil } from 'lodash';
import { Model, Types } from 'mongoose';
import { CompanyInvoiceSchemaDocument } from 'src/CompanyInvoice/CompanyInvoice.schema';
import * as pdf from 'pdf-parse';
import * as fs from 'fs';
import * as _ from 'lodash';
import { UserService } from 'src/user/user.service';
import { CompanyInvoice } from './dtos/CompanyInvoiceDTO';
import * as moment from 'moment';

import { SchedulerRegistryService } from 'src/schedulerRegistry/schedulerRegistry.service';
import { StringToTemplate } from 'src/utils';
import { EmailService } from 'src/emails/email.service';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { shouldRunCronJobs } from '../common/runtime/run-modes';
import { MailService } from 'src/MailService';
import { CompanyModule } from './../company/company.module';
import { CompanyService } from 'src/company/company.service';

@Injectable()
export class CompanyInvoiceService {
  constructor(
    @InjectModel('CompanyInvoice')
    private readonly CompanyInvoiceModule: Model<CompanyInvoiceSchemaDocument>,
    private readonly UserService: UserService,
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    private readonly companyService: CompanyService,
  ) {}

  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  async sendMailNotif(
    BC: any,
    mailTemplate: any,
    subject: string,
  ): Promise<void> {
    try {
      let listOfferHtml = '';
      BC.forEach((el: any) => {
        listOfferHtml = `${listOfferHtml}
        <tr>
        <td style="padding:0 0 36px 0;color:#153643;">

        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Nom du consuutant  : </span>
            ${el?.intervenant?.profileData?.header?.username}</p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Entreprise : </span> ${
          el?.client?.name
        }
        </p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Date de Fin : </span> ${
          el?.dueDate
        }
        </p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Numbre de jour : </span> ${Math.abs(
          Math.round(
            moment
              .duration(moment(el?.dueDate, 'YYYY-MM-DD').diff(moment()))
              .asDays(),
          ),
        )}
        </p>
    </td> 
    </tr>
    <hr/>
      `;
      });
      const html = StringToTemplate(
        {
          message: listOfferHtml,
        },
        mailTemplate.core,
      );
      const mail = {
        from: {
          name: 'Cooptalite Mailer',
          address: 'cooptalite.contact@cooptalite.com',
        },
        recipients: [
          {
            name: 'Portalite Facturation',
            address: 'portalite.gestion@gmail.com',
            //address: 'oussamabr58@gmail.com',
          },
          {
            name: 'Portalite Facturation 2',
            address: 'direction@portalite.fr',
            //address: 'ahmedbannour55@gmail.com',
          },
        ],
        subject: `[Notification SI] ${subject}`,
        html: html,
      };
      await this.mailService.sendMail(mail);
    } catch (error) {
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(`ERROR SEND MAIL SI NOTIF ===== > ${error}`);
    }
  }

  async saveCompanyInvoice(CompanyInvoiceDTO: CompanyInvoice): Promise<any> {
    try {
      const oldSi = await this.CompanyInvoiceModule.findOne({
        prestation: CompanyInvoiceDTO.prestation,
        intervenant: CompanyInvoiceDTO.intervenant,
      });

      if (!oldSi) {
        const newCompanyInvoice = await this.CompanyInvoiceModule.create(
          CompanyInvoiceDTO,
        );
        newCompanyInvoice.save();

        const SI = await this.CompanyInvoiceModule.findOne({
          prestation: CompanyInvoiceDTO.prestation,
          intervenant: CompanyInvoiceDTO.intervenant,
        }).populate([
          {
            path: 'intervenant',
            model: 'User',
          },
          {
            path: 'client',
            model: 'Company',
          },
          {
            path: 'structure',
            model: 'Company',
          },
        ]);

        return SI;
      } else {
        throw new HttpException(`Error: Already Exist`, HttpStatus.BAD_REQUEST);
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateCompanyInvoice(
    id: string,
    CompanyInvoiceDTO: CompanyInvoice,
  ): Promise<any> {
    const CompanyInvoice = await this.CompanyInvoiceModule.findById(id);
    try {
      const finalResCompanyInvoice =
        await this.CompanyInvoiceModule.findByIdAndUpdate(
          id,
          {
            $set: {
              client: CompanyInvoiceDTO.client ?? CompanyInvoice?.client,
              intervenant:
                CompanyInvoiceDTO.intervenant ?? CompanyInvoice?.intervenant,
              invoicefile:
                CompanyInvoiceDTO.invoicefile ?? CompanyInvoice?.invoicefile,
              IBAN: CompanyInvoiceDTO.IBAN ?? CompanyInvoice?.IBAN,
              numFact: CompanyInvoiceDTO.numFact ?? CompanyInvoice?.numFact,
              structure:
                CompanyInvoiceDTO.structure ?? CompanyInvoice?.structure,
              etablissement:
                CompanyInvoiceDTO.etablissement ??
                CompanyInvoice?.etablissement,
              amountTTC:
                CompanyInvoiceDTO.amountTTC ?? CompanyInvoice?.amountTTC,
              amountHT: CompanyInvoiceDTO.amountHT ?? CompanyInvoice?.amountHT,
              amountTVA:
                CompanyInvoiceDTO.amountTVA ?? CompanyInvoice?.amountTVA,
              nbdays: CompanyInvoiceDTO.nbdays ?? CompanyInvoice?.nbdays,
              month: CompanyInvoiceDTO.month ?? CompanyInvoice?.month,

              prestation:
                CompanyInvoiceDTO.prestation ?? CompanyInvoice?.prestation,
              prestationDueDate:
                CompanyInvoiceDTO.prestationDueDate ??
                CompanyInvoice?.prestationDueDate,

              dueDate: CompanyInvoiceDTO.dueDate ?? CompanyInvoice?.dueDate,
              status: CompanyInvoiceDTO.status ?? CompanyInvoice?.status,
              rejectReason:
                CompanyInvoiceDTO.rejectReason ?? CompanyInvoice?.rejectReason,
              allowGenFact:
                CompanyInvoiceDTO.allowGenFact ?? CompanyInvoice?.allowGenFact,
              list: CompanyInvoiceDTO.list ?? CompanyInvoice?.list,
              paymentDate:
                CompanyInvoiceDTO.status === 'payed' &&
                moment().format('YYYY-MM-DD'),
              totalamountHT:
                CompanyInvoiceDTO.totalamountHT ??
                CompanyInvoice?.totalamountHT,
              totalamountTVA:
                CompanyInvoiceDTO.totalamountTVA ??
                CompanyInvoice?.totalamountTVA,
              totalamountTTC:
                CompanyInvoiceDTO.totalamountTTC ??
                CompanyInvoice?.totalamountTTC,

              creactionDate:
                CompanyInvoiceDTO.creactionDate ??
                CompanyInvoice?.creactionDate,
              paymentDateExpected:
                CompanyInvoiceDTO.paymentDateExpected ??
                CompanyInvoice?.paymentDateExpected,
            },
          },
          { new: true },
        );

      const finalResCompanyInvoiceRes =
        await this.CompanyInvoiceModule.findById(id).populate([
          {
            path: 'intervenant',
            model: 'User',
          },
          {
            path: 'client',
            model: 'Company',
          },
          {
            path: 'structure',
            model: 'Company',
          },
        ]);

      return finalResCompanyInvoiceRes;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findAllCompanyInvoice(): Promise<CompanyInvoice[] | undefined> {
    const CompanyInvoice = await this.CompanyInvoiceModule.find().populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);

    if (!CompanyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return CompanyInvoice;
    }
  }

  async findCompanyInvoiceByFilter(
    filter: any,
  ): Promise<CompanyInvoice[] | undefined> {
    const objectFilter = {};

    if (filter?.month) {
      Object.assign(objectFilter, {
        month: {
          $regex: `${filter?.month ?? ''}.*`,
          $options: 'i',
        },
      });
    }

    if (filter?.prestation) {
      Object.assign(objectFilter, {
        prestation: {
          $regex: `${filter?.prestation ?? ''}.*`,
          $options: 'i',
        },
      });
    }

    // if (filter?.paymentDate) {
    //   Object.assign(objectFilter, {
    //     paymentDate: {
    //       $regex: `${filter?.paymentDate ?? ''}.*`,
    //       $options: 'i',
    //     },
    //   });
    // }

    if (filter.role === 'companyAdmin') {
      Object.assign(objectFilter, { client: filter.id });
    } else if (filter.role === 'member') {
      Object.assign(objectFilter, { intervenant: filter.id });
    }

    if (!_.isEmpty(filter?.and)) {
      Object.assign(objectFilter, { $and: filter.and });
    }

    const CompanyInvoice = await this.CompanyInvoiceModule.find(
      objectFilter,
    ).populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);

    if (!CompanyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      let invoiceFiltred = CompanyInvoice.filter((el: any) =>
        el.intervenant?.profileData?.header?.username
          ?.toLowerCase()
          .includes(filter?.searchTerm?.toLowerCase()),
      );

      let month;

      if (!isEmpty(filter?.prestation)) {
        month = filter?.prestation;
      } else {
        month = filter?.month;
      }

      invoiceFiltred = CompanyInvoice.filter((el: any) => {
        if (
          (isNil(el.intervenant?.dateOfEnd) ||
            isEmpty(el.intervenant?.dateOfEnd)) &&
          moment(el.intervenant?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
            moment(month, 'YYYY-MM'),
            'month',
          )
        ) {
          return true;
        } else {
          if (
            moment(month, 'YYYY-MM').isAfter(
              moment(el.intervenant?.dateOfEnd, 'YYYY-MM-DD'),
              'month',
            ) ||
            moment(el.intervenant?.dateOfStart, 'YYYY-MM-DD').isAfter(
              moment(month, 'YYYY-MM'),
              'month',
            )
          ) {
            return false;
          } else return true;
        }
      });

      if (!_.isEmpty(filter?.statusDue)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) => {
          const diff = moment(el?.dueDate, 'YYYY-MM-DD').diff(moment(), 'days');

          return filter?.statusDue?.includes(
            diff <= 0
              ? el.status.toLowerCase() !== 'payed'
                ? 'expiredNP'
                : 'expiredP'
              : el.status.toLowerCase() !== 'payed'
              ? 'notExpiredNP'
              : 'notExpiredP',
          );
        });
      }

      if (!isEmpty(filter?.paymentDate)) {
        invoiceFiltred = invoiceFiltred.filter(
          (el: any) =>
            !isEmpty(el?.invoice?.paymentDate) &&
            moment(filter?.paymentDate, 'YYYY-MM').format('YYYY-MM') ===
              moment(el?.paymentDate, 'YYYY-MM-DD').format('YYYY-MM'),
        );
      }

      if (!_.isEmpty(filter?.statusDuePrestation)) {
        invoiceFiltred = invoiceFiltred.filter((el: any) => {
          const diff = moment(el?.prestationDueDate, 'YYYY-MM-DD').diff(
            moment(),
            'days',
          );

          return filter?.statusDuePrestation?.includes(
            diff <= 0
              ? el.status.toLowerCase() !== 'payed'
                ? 'expiredNP'
                : 'expiredP'
              : el.status.toLowerCase() !== 'payed'
              ? 'notExpiredNP'
              : 'notExpiredP',
          );
        });
      }

      const page = filter?.page ?? 1;
      const perPage = filter?.perPage ?? 0;
      if (perPage > 0) {
        const total = invoiceFiltred.length;
        const start = (page - 1) * perPage;
        return { data: invoiceFiltred.slice(start, start + perPage), total, page, perPage } as any;
      }
      return { data: invoiceFiltred, total: invoiceFiltred.length, page: 1, perPage: 0 } as any;
    }
  }
  async findCompanyInvoiceByMonth(
    month: any,
  ): Promise<CompanyInvoice[] | undefined> {
    const objectFilter = {
      month: {
        $regex: `${month ?? ''}.*`,
        $options: 'i',
      },
    };

    const CompanyInvoice = await this.CompanyInvoiceModule.find(
      objectFilter,
    ).populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);

    if (!CompanyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return CompanyInvoice;
    }
  }

  async findAllCompanyInvoiceByClient(
    client: string,
  ): Promise<CompanyInvoice[] | undefined> {
    const CompanyInvoice = await this.CompanyInvoiceModule.find({
      client: client,
    }).populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);

    if (!CompanyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return CompanyInvoice;
    }
  }

  async getUserWithStatus(user: any, Invoices: any): Promise<any | undefined> {
    const fact = Invoices.filter((el) =>
      new Types.ObjectId(el.intervenant._id).equals(user._id),
    );

    return {
      user: user,
      invoice: !isEmpty(fact) ? fact : null,
    };
  }

  async findCompanyInvoiceStatus(
    filter: any,
  ): Promise<CompanyInvoice[] | undefined> {
    const objectFilter = {};

    if (!isEmpty(filter?.month)) {
      Object.assign(objectFilter, {
        month: {
          $regex: `${filter?.month ?? ''}.*`,
          $options: 'i',
        },
      });
    }

    if (!isEmpty(filter?.prestation)) {
      Object.assign(objectFilter, {
        prestation: {
          $regex: `${filter?.prestation ?? ''}.*`,
          $options: 'i',
        },
      });
    }

    // if (!isEmpty(filter?.paymentDate)) {
    //   Object.assign(objectFilter, {
    //     paymentDate: {
    //       $regex: `${filter?.paymentDate ?? ''}.*`,
    //       $options: 'i',
    //     },
    //   });
    // }

    let company = null;
    if (filter.role === 'companyAdmin') {
      company = await this.companyService.findCompanyById(filter.id);

      if (company?.companyType === 'internal') {
        Object.assign(objectFilter, { client: filter.id });
      } else {
        Object.assign(objectFilter, { structure: filter.id });
      }
    } else if (filter.role === 'member') {
      Object.assign(objectFilter, { intervenant: filter.id });
    }
    const companyInvoice = await this.CompanyInvoiceModule.find(
      objectFilter,
    ).populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);
    if (!companyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const usersData = await this.UserService.findUsersByType('freelance');

      let month;

      if (!isEmpty(filter?.prestation)) {
        month = filter?.prestation;
      } else {
        month = filter?.month;
      }

      let users = usersData.filter((user: any) => {
        if (
          (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
          moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
            moment(month, 'YYYY-MM'),
            'month',
          )
        ) {
          return true;
        } else {
          if (
            moment(month, 'YYYY-MM').isAfter(
              moment(user?.dateOfEnd, 'YYYY-MM-DD'),
              'month',
            ) ||
            moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(
              moment(month, 'YYYY-MM'),
              'month',
            )
          ) {
            return false;
          } else return true;
        }
      });

      if (filter?.role === 'member') {
        users = usersData.filter((user: any) =>
          new Types.ObjectId(filter.id).equals(user._id),
        );
      }

      if (filter?.role === 'companyAdmin') {
        if (company?.companyType === 'internal') {
          users = usersData.filter((user: any) =>
            new Types.ObjectId(filter.id).equals(user?.client?._id),
          );
        } else {
          users = usersData.filter((user: any) =>
            new Types.ObjectId(filter.id).equals(user?.structure?._id),
          );
        }
      }

      if (!isEmpty(filter?.company)) {
        users = users.filter((el: any) =>
          filter?.company?.includes(el?.client?.name),
        );
      }

      if (!isEmpty(filter?.structure)) {
        users = users.filter((el: any) =>
          filter?.structure?.includes(el?.structure?.name),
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
        users.forEach(async (el: any) => {
          arrayOfPromise.push(this.getUserWithStatus(el, companyInvoice));
        });
        await Promise.all(arrayOfPromise)
          .then((res) => {
            result = _.compact(res);
          })
          .catch((err) => {});

        let finalResult = [];

        result.forEach((el, index) => {
          if (el?.invoice?.length > 0) {
            el?.invoice.forEach((elm, ind) => {
              finalResult.push({
                invoice: elm,
                Fact: elm.status,
                user: el.user,
                id: _.uniqueId(),
              });
            });
          } else if (el?.invoice === null) {
            finalResult.push({
              invoice: null,
              Fact: 'Not Found',
              user: el?.user,
              id: _.uniqueId(),
            });
          }
        });

        if (!isEmpty(filter?.status)) {
          finalResult = finalResult.filter((el: any) =>
            filter?.status.includes(el.Fact),
          );
        }

        if (!isEmpty(filter?.paymentDate)) {
          finalResult = finalResult.filter(
            (el: any) =>
              !isEmpty(el?.invoice?.paymentDate) &&
              moment(filter?.paymentDate, 'YYYY-MM').format('YYYY-MM') ===
                moment(el?.invoice?.paymentDate, 'YYYY-MM-DD').format(
                  'YYYY-MM',
                ),
          );
        }

        if (!_.isEmpty(filter?.statusDue)) {
          finalResult = finalResult.filter((el: any) => {
            const diff = moment(el.invoice?.dueDate, 'YYYY-MM-DD').diff(
              moment(),
              'days',
            );

            return filter?.statusDue?.includes(
              diff <= 0
                ? el?.invoice?.status.toLowerCase() !== 'payed'
                  ? 'expiredNP'
                  : 'expiredP'
                : el?.invoice?.status.toLowerCase() !== 'payed'
                ? 'notExpiredNP'
                : 'notExpiredP',
            );
          });
        }

        if (!_.isEmpty(filter?.statusDuePrestation)) {
          finalResult = finalResult.filter((el: any) => {
            const diff = moment(
              el.invoice?.prestationDueDate,
              'YYYY-MM-DD',
            ).diff(moment(), 'days');

            return filter?.statusDue?.includes(
              diff <= 0
                ? el?.invoice?.status.toLowerCase() !== 'payed'
                  ? 'expiredNP'
                  : 'expiredP'
                : el?.invoice?.status.toLowerCase() !== 'payed'
                ? 'notExpiredNP'
                : 'notExpiredP',
            );
          });
        }

        return _.sortBy(finalResult, [
          function (o: any) {
            return String(o.user?.profileData?.header?.username);
          },
        ]);
      }
    }
  }

  async findAllCompanyInvoiceByintervenant(
    intervenant: string,
  ): Promise<CompanyInvoice[] | undefined> {
    const CompanyInvoice = await this.CompanyInvoiceModule.find({
      intervenant: intervenant,
    }).populate([
      {
        path: 'intervenant',
        model: 'User',
      },
      {
        path: 'client',
        model: 'Company',
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);

    if (!CompanyInvoice) {
      throw new HttpException(
        'No CompanyInvoice is Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return CompanyInvoice;
    }
  }

  async getCompanyInvoicedata(fileName: string): Promise<any | undefined> {
    const dataBuffer = fs.readFileSync(
      process.env.UPLOAD_LOCATION + '/' + fileName,
    );
    const data = await pdf(dataBuffer).then((data) => data.text);

    const lines = data.split('\n');

    let numFact = '',
      month = '',
      dueDate = '',
      nbdays = '',
      amountTTC = '',
      amountTVA = '',
      amountHT = '';
    let lengthFactIndex = 0;
    let dates = [];

    //*****getting nbdays */

    if (data.indexOf('uantit') !== -1) {
      data
        .substring(data.indexOf('uantit'), data.length)
        .replace('20%', '')
        .replace('20 %', '')
        .split('')
        .every((char) => {
          if ((char !== ',' && nbdays.length === 2) || nbdays.length === 4) {
            return false;
          } else if (
            (!isNaN(Number(char)) || char == ',') &&
            char !== ' ' &&
            char !== '\n'
          ) {
            nbdays += char;
          }

          return true;
        });
    }
    //*****end getting nbdays */

    // first iteration
    lines.forEach((line, i) => {
      if (!isEmpty(line)) {
        //*****getting dates */
        const result = line.match('[0-9]{2}([-/ .])[0-9]{2}[-/ .][0-9]{4}');
        if (!isNil(result)) {
          dates.push({ date: result[0], separator: result[1] });
        }
        /*******end getting dates */

        //*****getting TTC */
        const isTotalAmount =
          _.deburr(line).includes('TTC') ||
          _.deburr(line).includes('ttc') ||
          _.deburr(line).includes('T.T.C');

        if (isTotalAmount) {
          const lineformatted = _.deburr(line);
          const index =
            lineformatted.indexOf('TTC') === -1
              ? lineformatted.indexOf('ttc')
              : lineformatted.indexOf('TTC') == -1
              ? lineformatted.indexOf('T.T.C')
              : lineformatted.indexOf('TTC');
          lineformatted
            .substring(index, lineformatted.length)
            .split('')
            .forEach((char) => {
              if ((!isNaN(Number(char)) || char == ',') && char !== ' ') {
                amountTTC += char;
              }
            });
          // check next line if no number exist
          if (amountTTC === '') {
            const lineformatted = _.deburr(lines[i + 1]);
            lineformatted.split('').forEach((char) => {
              if ((!isNaN(Number(char)) || char == ',') && char !== ' ') {
                amountTTC += char;
              }
            });
          }
        }
        /*******end getting TTC */

        //*****getting HT */
        const isHT =
          _.deburr(line).includes('TOTAL HT') ||
          _.deburr(line).includes('Total HT') ||
          _.deburr(line).includes('Total H.T') ||
          _.deburr(line).includes('Total net HT');

        if (isHT) {
          const lineformatted = _.deburr(line);
          const index =
            lineformatted.indexOf('TOTAL HT') === -1
              ? lineformatted.indexOf('Total HT')
              : lineformatted.indexOf('TOTAL HT') == -1
              ? lineformatted.indexOf('Total H.T')
              : lineformatted.indexOf('TOTAL HT');
          lineformatted
            .substring(index, lineformatted.length)
            .split('')
            .forEach((char) => {
              if ((!isNaN(Number(char)) || char == ',') && char !== ' ') {
                amountHT += char;
              }
            });
        }
        /*******end getting HT */

        //*****getting TVA */
        const isTVA =
          _.deburr(line).includes('TVA (20%)') ||
          _.deburr(line).includes('TOTAL TVA') ||
          _.deburr(line).includes('Total TVA') ||
          _.deburr(line).includes('TVA 20%') ||
          _.deburr(line).includes('TVA 20 %') ||
          _.deburr(line).includes('TVA 20,00%');

        if (isTVA) {
          const lineformatted = _.deburr(line);

          const index =
            lineformatted.indexOf('TVA (20%)') === -1
              ? lineformatted.indexOf('TOTAL TVA')
              : lineformatted.indexOf('TVA (20%)') == -1
              ? lineformatted.indexOf('Total TVA') == -1
                ? lineformatted.indexOf('TVA 20%')
                : lineformatted.indexOf('Total TVA')
              : lineformatted.indexOf('TVA (20%)') == -1
              ? lineformatted.indexOf('TVA 20 %')
              : lineformatted.indexOf('TVA (20%)');
          const length =
            lineformatted.indexOf('TVA (20%)') === -1
              ? 'TOTAL TVA'.length
              : lineformatted.indexOf('TVA (20%)') == -1
              ? lineformatted.indexOf('Total TVA') == -1
                ? 'TVA 20%'.length
                : 'Total TVA'.length
              : lineformatted.indexOf('TVA (20%)') == -1
              ? 'TVA 20 %'.length
              : 'TVA (20%)'.length;

          lineformatted
            .substring(index + length - 1, lineformatted.length)
            .split('')
            .forEach((char) => {
              if ((!isNaN(Number(char)) || char == ',') && char !== ' ') {
                amountTVA += char;
              }
            });
        }
        /*******end getting TVA */

        //*****getting numfact */

        let indexOfnumFact = _.lowerCase(_.deburr(line)).indexOf(
          'n de facture',
        );
        lengthFactIndex = 'n de facture'.length;
        if (indexOfnumFact === -1) {
          indexOfnumFact = _.lowerCase(_.deburr(line)).indexOf('facture n');
          lengthFactIndex = 'facture n'.length;
        }
        if (indexOfnumFact === -1) {
          indexOfnumFact = _.lowerCase(_.deburr(line)).indexOf('n facture');
          lengthFactIndex = 'n facture'.length;
        }
        if (indexOfnumFact === -1) {
          indexOfnumFact = _.lowerCase(_.deburr(line)).indexOf(
            'numero de facture',
          );
          lengthFactIndex = 'numero de facture'.length;
        }

        if (indexOfnumFact !== -1 && numFact === '') {
          const selectedLine = line
            .substring(indexOfnumFact + lengthFactIndex, line.length)
            .replace('N°', '')
            .replace('N °', '');
          let endOfNumfact = 0;
          let startOfNumFact = 0;
          let isStarted = false;

          selectedLine.split('').every((char, i) => {
            if (char !== '°' && char !== ':' && char !== ' ' && !isStarted) {
              startOfNumFact = i;
              isStarted = true;
            }
            if (isStarted && char === ' ' && endOfNumfact === 0) {
              endOfNumfact = i;
              return false;
            }
            return true;
          });
          // console.log(
          //   '------->>iteration1->>>',
          //   selectedLine,
          //   startOfNumFact,
          //   endOfNumfact,
          // );
          numFact = selectedLine.substring(
            startOfNumFact,
            endOfNumfact !== 0 ? endOfNumfact : selectedLine.length,
          );
        }
        /*******end getting dates */
      }
    });
    // second iteration only numfact processing
    if (isEmpty(numFact) || isNil(numFact)) {
      lines.forEach((line) => {
        if (!isEmpty(line)) {
          //*****getting nbdays */

          if (data.indexOf('Qté') !== -1) {
            data
              .substring(data.indexOf('Qté'), data.length)
              .replace('20%', '')
              .replace('20 %', '')
              .split('')
              .every((char) => {
                if (
                  (char !== ',' && nbdays.length === 2) ||
                  nbdays.length === 4
                ) {
                  return false;
                } else if (
                  (!isNaN(Number(char)) || char == ',') &&
                  char !== ' ' &&
                  char !== '\n'
                ) {
                  nbdays += char;
                }

                return true;
              });
          }
          //*****end getting nbdays */

          //*****getting numfact */

          const indexOfnumFact = _.lowerCase(_.deburr(line)).indexOf('facture');
          lengthFactIndex = 'facture'.length;

          if (indexOfnumFact !== -1 && numFact === '') {
            const selectedLine = line.substring(
              indexOfnumFact + lengthFactIndex,
              line.length,
            );
            let endOfNumfact = 0;
            let startOfNumFact = 0;
            let isStarted = false;

            selectedLine.split('').every((char, i) => {
              if (
                char !== '°' &&
                char !== ':' &&
                char !== ' ' &&
                char !== '-' &&
                !isStarted
              ) {
                startOfNumFact = i;
                isStarted = true;
              }
              if (startOfNumFact > 0 && char === ' ' && endOfNumfact === 0) {
                endOfNumfact = i;
                return false;
              }
              return true;
            });
            numFact = selectedLine.substring(
              startOfNumFact,
              endOfNumfact !== 0 ? endOfNumfact : selectedLine.length,
            );
          }
          //*****getting numfact */
        }
      });
    }
    dates = dates.filter(
      (item) =>
        (moment(item.date, 'DD/MM/YYYY', true).isValid() ||
          moment(item.date, 'MM/DD/YYYY', true).isValid()) &&
        Number(item.date.split(item?.separator)[2]) > 2020,
    );

    if (dates.length >= 2) {
      if (
        moment(dates[0]?.date, [
          `DD${dates[0]?.separator}MM${dates[0]?.separator}YYYY`,
          `MM${dates[0]?.separator}DD${dates[0]?.separator}YYYY`,
        ]).isBefore(
          moment(dates[1]?.date, [
            `DD${dates[1]?.separator}MM${dates[1]?.separator}YYYY`,
            `MM${dates[1]?.separator}DD${dates[1]?.separator}YYYY`,
          ]),
        )
      ) {
        month = moment(dates[0]?.date, [
          `DD${dates[0]?.separator}MM${dates[0]?.separator}YYYY`,
          `MM${dates[0]?.separator}DD${dates[0]?.separator}YYYY`,
        ]).format('YYYY-MM-DD');
        dueDate = moment(dates[1]?.date, [
          `DD${dates[1]?.separator}MM${dates[1]?.separator}YYYY`,
          `MM${dates[1]?.separator}DD${dates[1]?.separator}YYYY`,
        ]).format('YYYY-MM-DD');
      } else {
        dueDate = moment(dates[0]?.date, [
          `DD${dates[0]?.separator}MM${dates[0]?.separator}YYYY`,
          `MM${dates[0]?.separator}DD${dates[0]?.separator}YYYY`,
        ]).format('YYYY-MM-DD');
        month = moment(dates[1]?.date, [
          `DD${dates[1]?.separator}MM${dates[1]?.separator}YYYY`,
          `MM${dates[1]?.separator}DD${dates[1]?.separator}YYYY`,
        ]).format('YYYY-MM-DD');
      }
    } else {
      month = moment(dates[0]?.date, [
        `DD${dates[0]?.separator}MM${dates[0]?.separator}YYYY`,
        `MM${dates[0]?.separator}DD${dates[0]?.separator}YYYY`,
      ]).format('YYYY-MM-DD');
    }

    dates.forEach((el) => {
      if (
        !moment(el.date, [
          `DD${el.separator}MM${el.separator}YYYY`,
          `MM${el.separator}DD${el.separator}YYYY`,
        ]).isValid()
      ) {
        throw new HttpException('invalid Date', HttpStatus.NOT_ACCEPTABLE);
      }
    });

    return { numFact, month, dueDate, nbdays, amountTTC, amountHT, amountTVA };
  }

  async deleteCompanyInvoice(
    id: string,
  ): Promise<CompanyInvoice[] | undefined> {
    const CompanyInvoice = await this.CompanyInvoiceModule.findOneAndDelete({
      _id: id,
    });

    if (!CompanyInvoice) {
      throw new HttpException(
        'CompanyInvoice Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      const finalCompanyInvoice =
        await this.CompanyInvoiceModule.find().populate([
          {
            path: 'intervenant',
            model: 'User',
          },
          {
            path: 'client',
            model: 'Company',
          },
        ]);
      return finalCompanyInvoice;
    }
  }

  async startCrone() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`00 00 * * 7`, async () => {
      const sIs = await this.findAllCompanyInvoice();
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(
        `RUNING CRONJOB SI SERVICE ==== > ${moment().format('YYYY-MM-DD')}`,
      );

      const mailTemplate: any =
        await this.emailService.getconfigEmailBynameMailing('SI_NOTIF');

      const sIExp = sIs.filter(
        (el) =>
          moment(el?.dueDate, 'YYYY-MM-DD').isValid() &&
          moment().isSameOrAfter(moment(el?.dueDate, 'YYYY-MM-DD')) &&
          el?.status?.toLowerCase() !== 'payed',
      );

      if (!isEmpty(sIExp)) {
        await this.sendMailNotif(
          sIExp,
          mailTemplate,
          'Liste des factures fournisseur arrive à échéance et non payée',
        );
      }
    });

    this.schedulerRegistry.addCronJob('weeklySI', job);
    job.start();
  }
}
