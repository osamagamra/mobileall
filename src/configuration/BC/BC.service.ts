/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  forwardRef,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { BCSchema, BCSchemaDocument } from 'src/configuration/BC/BC.schema';
import { isEmpty, isNaN, isNil, forEach } from 'lodash';
import { Model, Types, mongo } from 'mongoose';
import { BC } from 'src/configuration/BC/dtos/BC.DTO';
import * as pdf from 'pdf-parse';
import * as fs from 'fs';
import * as path from 'path';
import * as _ from 'lodash';
import * as Tesseract from 'tesseract.js';
import * as puppeteer from 'puppeteer';
import { UserModule } from './../../user/user.module';
import { UserService } from './../../user/user.service';
import { SchedulerRegistryService } from 'src/schedulerRegistry/schedulerRegistry.service';
import * as moment from 'moment';
import { StringToTemplate } from 'src/utils';
import { EmailService } from 'src/emails/email.service';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { shouldRunCronJobs } from '../../common/runtime/run-modes';
import { MailService } from 'src/MailService';
import { InvoiceDocument } from 'src/invoice/Invoice.schema';
import { CRAService } from 'src/CRA/cra.service';
@Injectable()
export class BCService {
  constructor(
    @InjectModel('BC')
    private readonly BCModule: Model<BCSchemaDocument>,

    @InjectModel('Invoice')
    private readonly InvoiceModule: Model<InvoiceDocument>,

    private readonly UserService: UserService,
    private readonly schedulerRegistryService: SchedulerRegistryService,
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    @Inject(forwardRef(() => CRAService))
    private readonly CRAService: CRAService,
  ) {}

  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  /**
   * Compute working days for a BC.
   * - If enddate is a valid date: compute from startdate to enddate
   * - If enddate is "NA" (reconduction): compute current 3-month period
   *   based on startdate, rolling every 3 months
   */
  private computeWorkingDays(
    startdate: string,
    enddate: string,
    reconduction: boolean,
  ): number {
    const startM = moment(startdate, ['DD-MM-YYYY', 'YYYY-MM-DD']);
    if (!startM.isValid()) return 0;

    let effectiveStart: string;
    let effectiveEnd: string;

    const endM = moment(enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']);

    if (!reconduction && endM.isValid()) {
      // Fixed end date — normal calculation
      effectiveStart = startM.format('YYYY-MM-DD');
      effectiveEnd = endM.format('YYYY-MM-DD');
    } else {
      // Reconduction (enddate = "NA") — compute current 3-month period
      const now = moment();
      const monthsSinceStart = now.diff(startM, 'months');
      const currentPeriod = Math.max(0, Math.floor(monthsSinceStart / 3));
      const periodStart = startM.clone().add(currentPeriod * 3, 'months');
      const periodEnd = periodStart.clone().add(3, 'months').subtract(1, 'day');

      effectiveStart = periodStart.format('YYYY-MM-DD');
      effectiveEnd = periodEnd.format('YYYY-MM-DD');
    }

    try {
      const work = this.CRAService.getWorkingDaysFR(
        effectiveStart,
        effectiveEnd,
        { type: 'ouvre', includeEnd: true, returnDates: true },
      );
      return work?.count ?? 0;
    } catch {
      return 0;
    }
  }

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

        <p> <span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > BC N°: </span> ${
          el.numBC
        }</p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Nom du consuutant  : </span>
            ${el?.consultant?.profileData?.header?.username}</p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Entreprise : </span> ${
          el?.entreprise?.name
        }
        </p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Date de Fin : </span> ${
          el?.enddate
        }
        </p>
        <p><span style="font-size:15px;margin:0 0 20px 0;font-family:Arial,sans-serif;font-weight: bold;" > Numbre de jour : </span> ${Math.abs(
          Math.round(
            moment
              .duration(moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).diff(moment()))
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
            name: 'Portalite Direction',
            address: 'direction@portalite.fr',
            //address: 'oussamabr58@gmail.com',
          },
        ],
        subject: `[Notification BDC] ${subject}`,
        html: html,
      };
      await this.mailService.sendMail(mail);
    } catch (error) {
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(`ERROR SEND MAIL BC NOTIF ===== > ${error}`);
    }
  }

  async saveBC(BCDTO: BC): Promise<any> {
    // Validate required fields
    if (
      !BCDTO.numBC ||
      BCDTO.numBC === 'None' ||
      isEmpty(String(BCDTO.numBC).trim())
    ) {
      throw new HttpException(
        'Le numéro de BDC est obligatoire',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!BCDTO.startdate || BCDTO.startdate === 'Invalid date' || BCDTO.startdate === 'NA') {
      throw new HttpException(
        'La date de début est obligatoire',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!BCDTO.bcfile || isEmpty(String(BCDTO.bcfile).trim())) {
      throw new HttpException(
        'La pièce jointe est obligatoire',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      const companyUser = await this.UserService.findUserById(BCDTO.consultant);
      const mailTemplate: any =
        await this.emailService.getconfigEmailBynameMailing('BC_NOTIF');
      await this.BCModule.updateMany(
        { consultant: BCDTO.consultant },
        {
          status: 'Archived',
        },
      );
      const workCount = this.computeWorkingDays(
        BCDTO?.startdate,
        BCDTO?.enddate,
        !!BCDTO?.reconduction,
      );

      const newBC = await this.BCModule.create({
        ...BCDTO,
        entreprise: BCDTO?.entreprise,
        daysInWorking: workCount,
      });
      newBC.save();

      // const emailDate = moment(BCDTO.enddate, 'DD-MM-YYYY').subtract(7, 'd');
      // const diffday = Math.round(
      //   moment
      //     .duration(moment(emailDate, 'DD-MM-YYYY').diff(moment()))
      //     .asDays(),
      // );
      // const Milisecondes = diffday * 24 * 60 * 60 * 1000;

      // this.schedulerRegistryService.addTimeout(
      //   newBC._id,
      //   Milisecondes,
      //   this.sendMailNotif(newBC, mailTemplate, companyUser.user),
      // );
      return newBC;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findBCByUser(
    user: any,
    BDC: any,
    filter: any,
  ): Promise<any | undefined> {
    const BCByUser: any = BDC.filter((el: any) =>
      new Types.ObjectId(el.consultant._id).equals(user?._id),
    );

    // if (!_.isEmpty(filter?.status)) {
    //   BCByUser = BCByUser.filter(
    //     (bc) =>
    //       (filter?.status.includes(
    //         `${
    //           moment
    //             .duration(moment(bc?.enddate, 'DD-MM-YYYY').diff(moment()))
    //             .asDays() <= 0
    //             ? 'expired'
    //             : 'valid'
    //         }`,
    //       ) &&
    //         bc.status !== 'Archived' &&
    //         !(
    //           !isNil(bc?.consultant?.dateOfEnd) &&
    //           !isEmpty(bc?.consultant?.dateOfEnd) &&
    //           moment().isAfter(moment(bc?.consultant?.dateOfEnd))
    //         )) ||
    //       (((!isNil(bc?.consultant?.dateOfEnd) &&
    //         !isEmpty(bc?.consultant?.dateOfEnd) &&
    //         moment().isAfter(moment(bc?.consultant?.dateOfEnd))) ||
    //         bc.status === 'Archived') &&
    //         filter?.status.includes('Archived')),
    //   );
    // }

    return { BCByUser: isEmpty(BCByUser) ? null : BCByUser, user: user };
  }

  async findBCByFilters(filter: any): Promise<any> {
    const BCs: any = await this.BCModule.find().populate([
      {
        path: 'consultant',
        model: 'User',
        select: ['profileData', 'dateOfEnd'],
      },
      {
        path: 'entreprise',
        model: 'Company',
      },
    ]);

    if (!BCs) {
      throw new HttpException('No BCs is Found ', HttpStatus.NOT_FOUND);
    } else {
      let usersData = await this.UserService.findUsersMembers();

      if (!isEmpty(filter?.search)) {
        usersData = usersData.filter((user: any) =>
          user.profileData?.header?.username
            ?.toLowerCase()
            .includes(filter?.search?.toLowerCase()),
        );
      }

      usersData = usersData.filter((user: any) => {
        if (
          (_.isNil(user?.dateOfEnd) || _.isEmpty(user?.dateOfEnd)) &&
          moment(user?.dateOfStart, 'YYYY-MM-DD').isSameOrBefore(
            moment(),
            'month',
          )
        ) {
          return true;
        } else {
          if (
            moment().isAfter(moment(user?.dateOfEnd, 'YYYY-MM-DD'), 'month') ||
            moment(user?.dateOfStart, 'YYYY-MM-DD').isAfter(moment(), 'month')
          ) {
            return false;
          } else return true;
        }
      });

      if (usersData) {
        let result: any[] = [];
        const arrayOfPromise: any[] = [];

        usersData.forEach((el: any) => {
          arrayOfPromise.push(this.findBCByUser(el, BCs, filter));
        });

        await Promise.all(arrayOfPromise)
          .then((res) => {
            result = _.compact(res);
            return result;
          })
          .catch((err) => {});

        let finalResult: any[] = [];
        result.forEach((el) => {
          if (el?.BCByUser?.length > 0) {
            el?.BCByUser.forEach((elm) => {
              finalResult.push({
                BCByUser: elm,
                user: el.user,
                id: _.uniqueId(),
              });
            });
          } else if (el?.BCByUser === null) {
            finalResult.push({
              BCByUser: null,
              user: el?.user,
              id: _.uniqueId(),
            });
          }
        });

        if (!isEmpty(filter?.status)) {
          finalResult = finalResult.filter((el: any) =>
            filter?.status.includes(
              !_.isNil(el?.BCByUser)
                ? moment
                    .duration(
                      moment(el?.BCByUser?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).diff(
                        moment(),
                      ),
                    )
                    .asDays() <= 0 && el?.BCByUser?.status !== 'Archived'
                  ? 'expired'
                  : (el?.BCByUser.status !== 'Archived' && 'valid') ||
                    (el?.BCByUser.status === 'Archived' && 'Archived')
                : 'not Found',
            ),
          );
        }

        if (!isEmpty(filter?.reconduction)) {
          finalResult = finalResult.filter((el: any) =>
            filter?.reconduction
              ?.map((el) => (el ? 'true' : 'false'))
              .includes(el?.BCByUser?.reconduction ? 'true' : 'false'),
          );
        }

        if (!isEmpty(filter?.company)) {
          finalResult = finalResult.filter((el: any) =>
            filter?.company?.includes(el?.BCByUser?.entreprise?.name),
          );
        }

        if (!_.isEmpty(filter?.affacturage)) {
          finalResult = finalResult.filter((el: any) =>
            filter?.affacturage
              ?.map((el) => (el ? 'true' : 'false'))
              .includes(
                el?.BCByUser?.entreprise?.affacturage ? 'true' : 'false',
              ),
          );
        }

        const page = filter?.page ?? 1;
        const perPage = filter?.perPage ?? 0;

        if (perPage > 0) {
          const total = finalResult.length;
          const start = (page - 1) * perPage;
          const paginatedData = finalResult.slice(start, start + perPage);
          return { data: paginatedData, total, page, perPage };
        }

        return { data: finalResult, total: finalResult.length, page: 1, perPage: 0 };
      }
    }
  }
  async findBCValidByUserId(userId: string): Promise<BCSchema[] | undefined> {
    const BCs: any = await this.BCModule.find({ consultant: userId });
    if (!BCs) {
      throw new HttpException('No BCs is Found ', HttpStatus.NOT_FOUND);
    } else {
      const BC = BCs.find((el) => {
        if (
          moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).isValid() &&
          !isEmpty(el?.enddate) &&
          !isNil(el?.enddate) &&
          el?.enddate !== 'NA'
        ) {
          return (
            moment
              .duration(moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).diff(moment()))
              .asDays() > 0
          );
        } else return true;
      });
      return BC;
    }
  }

  async UpdateInvoiceNumFact(
    newPurchaseorder: string,
    date: string,
    userId: string,
  ): Promise<any> {
    try {
      const Oldinvoices: any = await this.InvoiceModule.find({
        dateFact: {
          $regex: `${date ?? ''}.*`,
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

      return Oldinvoices;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBC(id: string, BCDTO: BC): Promise<any> {
    // Validate required fields
    const numBC = BCDTO.numBC;
    if (numBC && (numBC === 'None' || isEmpty(String(numBC).trim()))) {
      throw new HttpException(
        'Le numéro de BDC est obligatoire',
        HttpStatus.BAD_REQUEST,
      );
    }

    const BC = await this.BCModule.findById(id);

    const workCount = this.computeWorkingDays(
      BCDTO?.startdate ?? BC?.startdate,
      BCDTO?.enddate ?? BC?.enddate,
      !!(BCDTO?.reconduction ?? BC?.reconduction),
    );

    try {
      await this.BCModule.findByIdAndUpdate(
        id,
        {
          $set: {
            entreprise: BCDTO.entreprise ?? BC?.entreprise,
            consultant: BCDTO.consultant ?? BC?.consultant,
            bcfile: BCDTO.bcfile ?? BC?.bcfile,
            numBC: BCDTO.numBC ?? BC?.numBC,
            startdate: BCDTO.startdate ?? BC?.startdate,
            enddate: BCDTO.enddate ?? BC?.enddate,
            status: BCDTO.status ?? BC?.status,
            reconduction: BCDTO.reconduction ?? BC?.reconduction,
            nbworkingDays: BCDTO.nbworkingDays ?? BC?.nbworkingDays,
            daysInWorking: workCount,
          },
        },
        { new: true },
      );

      //update Fact
      await this.UpdateInvoiceNumFact(
        BCDTO.numBC,
        moment().format('YYYY-MM'),
        BCDTO.consultant,
      );

      const finalBC = await this.BCModule.find().populate([
        {
          path: 'consultant',
          model: 'User',
          select: ['profileData'],
        },
        {
          path: 'entreprise',
          model: 'Company',
        },
      ]);
      return finalBC;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBCworkingDays(id: string): Promise<any> {
    const BC = await this.BCModule.findById(id);
    const start = moment(BC?.startdate, ['DD-MM-YYYY', 'YYYY-MM-DD'], true);
    if (!start.isValid()) return 'skip - invalid startdate';

    // Compute effective end date
    let effectiveEnd: moment.Moment;
    const end = moment(BC?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD'], true);
    if (!BC?.reconduction && end.isValid()) {
      effectiveEnd = end;
    } else {
      // Reconduction: current 3-month period
      const now = moment();
      const monthsSinceStart = now.diff(start, 'months');
      const currentPeriod = Math.max(0, Math.floor(monthsSinceStart / 3));
      const periodStart = start.clone().add(currentPeriod * 3, 'months');
      effectiveEnd = periodStart.clone().add(3, 'months').subtract(1, 'day');
    }

    const work = await this.CRAService.getFrWorkingDaysWithUserCra({
      dateStart: start.format('YYYY-MM-DD'),
      dateEnd: effectiveEnd.format('YYYY-MM-DD'),
      type: 'ouvre',
      userId: BC?.consultant,
      returnDates: false,
    });

    try {
      await this.BCModule.findByIdAndUpdate(
        id,
        {
          $set: {
            daysInWorking: work.count,
            nbworkingDays: work.userWorkingday,
          },
        },
        { new: true },
      );

      return 'ok';
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBCdaysInWorkingALL(): Promise<{
    total: number;
    updated: number;
    skipped: number;
    cleaned: number;
  }> {
    // ── Step 1: Clean corrupted BDC ──
    let cleaned = 0;

    // Delete BDC with "Invalid date" in startdate or enddate
    const deletedInvalid = await this.BCModule.deleteMany({
      $or: [
        { startdate: 'Invalid date' },
        { enddate: 'Invalid date' },
      ],
    });
    cleaned += deletedInvalid.deletedCount ?? 0;

    // Delete BDC with numBC = "None" or null or empty
    const deletedBadNum = await this.BCModule.deleteMany({
      $or: [
        { numBC: 'None' },
        { numBC: null },
        { numBC: '' },
      ],
    });
    cleaned += deletedBadNum.deletedCount ?? 0;

    // ── Step 2: Recalculate daysInWorking for all valid BDC ──
    const bcList = await this.BCModule.find().lean();

    if (!bcList?.length) {
      return { total: 0, updated: 0, skipped: 0, cleaned };
    }

    const bulkOps: any[] = [];
    let skipped = 0;

    for (const bc of bcList) {
      const start = moment(bc?.startdate, ['DD-MM-YYYY', 'YYYY-MM-DD'], true);

      // Skip BDC with invalid or NA startdate (not yet submitted)
      if (!start.isValid() || bc?.startdate === 'NA') {
        skipped++;
        continue;
      }

      const end = moment(bc?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD'], true);

      // Determine effective end date
      let effectiveEnd: moment.Moment;
      if (bc?.reconduction && (!end.isValid() || bc?.enddate === 'NA')) {
        // Reconduction: current 3-month period from startdate
        const now = moment();
        const monthsSinceStart = now.diff(start, 'months');
        const currentPeriod = Math.max(0, Math.floor(monthsSinceStart / 3));
        const periodStart = start.clone().add(currentPeriod * 3, 'months');
        effectiveEnd = periodStart.clone().add(3, 'months').subtract(1, 'day');
      } else if (end.isValid()) {
        // Fixed end date
        effectiveEnd = end;
      } else {
        // enddate = "NA" but no reconduction → BDC not yet submitted, skip
        skipped++;
        continue;
      }

      const work = await this.CRAService.getFrWorkingDaysWithUserCra({
        dateStart: start.format('YYYY-MM-DD'),
        dateEnd: effectiveEnd.format('YYYY-MM-DD'),
        type: 'ouvre',
        userId: bc?.consultant?.toString(),
        returnDates: false,
      });

      bulkOps.push({
        updateOne: {
          filter: { _id: bc._id },
          update: {
            $set: {
              daysInWorking: work.count,
              nbworkingDays: work.userWorkingday,
            },
          },
        },
      });
    }

    if (!bulkOps.length) {
      return { total: bcList.length, updated: 0, skipped, cleaned };
    }

    try {
      const res = await this.BCModule.bulkWrite(bulkOps, { ordered: false });

      const updated =
        (res as any).modifiedCount ??
        (res as any).nModified ??
        (res as any).nMatched ??
        0;

      return { total: bcList.length, updated, skipped, cleaned };
    } catch (err: any) {
      throw new HttpException(`Error: ${err?.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBCStatus(id: string, status: string): Promise<any> {
    try {
      await this.BCModule.findByIdAndUpdate(
        id,
        {
          $set: {
            status: status,
          },
        },
        { new: true },
      );

      const finalBC = await this.BCModule.find().populate([
        {
          path: 'consultant',
          model: 'User',
          select: ['profileData'],
        },
        {
          path: 'entreprise',
          model: 'Company',
        },
      ]);
      return finalBC;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findAllBC(): Promise<BC[] | undefined> {
    const BC = await this.BCModule.find().populate([
      {
        path: 'consultant',
        model: 'User',
        select: ['profileData', 'dateOfEnd'],
      },
      {
        path: 'entreprise',
        model: 'Company',
      },
    ]);

    if (!BC) {
      throw new HttpException('No BC is Found ', HttpStatus.NOT_FOUND);
    } else {
      return BC;
    }
  }
  async findAllBCByMonth(month: string): Promise<BC[] | undefined> {
    const BC = await this.BCModule.find({ month: month }).populate([
      {
        path: 'consultant',
        model: 'User',
        select: ['profileData', 'dateOfEnd'],
      },
      {
        path: 'entreprise',
        model: 'Company',
      },
    ]);

    if (!BC) {
      throw new HttpException('No BC is Found ', HttpStatus.NOT_FOUND);
    } else {
      return BC;
    }
  }
  /**
   * Extract BDC data from PDF file (native text or OCR fallback)
   * Returns: { numBC, startdate, enddate, reconduction }
   */
  async getBCdata(bcname: string): Promise<any | undefined> {
    const filePath = process.env.UPLOAD_LOCATION + '/' + bcname;
    const dataBuffer = fs.readFileSync(filePath);

    // Step 1: Try native PDF text extraction
    let text = '';
    try {
      const pdfData = await pdf(dataBuffer);
      text = pdfData.text || '';
    } catch {
      text = '';
    }

    // Step 2: If text is too short, fallback to OCR
    if (text.replace(/\s/g, '').length < 30) {
      this.logger.log('PDF text too short, falling back to OCR...');
      text = await this.extractTextWithOCR(filePath);
    }

    // Step 3: Parse extracted text
    return this.parseBCText(text);
  }

  /**
   * OCR fallback: convert PDF to image with Puppeteer, then OCR with Tesseract
   */
  private async extractTextWithOCR(filePath: string): Promise<string> {
    try {
      // Convert PDF to image using Puppeteer
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();

      // Load PDF as data URI
      const pdfBuffer = fs.readFileSync(filePath);
      const base64 = pdfBuffer.toString('base64');
      const dataUri = `data:application/pdf;base64,${base64}`;

      await page.goto(dataUri, { waitUntil: 'networkidle0', timeout: 30000 });
      await page.setViewport({ width: 1200, height: 1600 });

      // Screenshot the rendered PDF
      const screenshotBuffer = await page.screenshot({
        fullPage: true,
        type: 'png',
      });
      await browser.close();

      // OCR the screenshot
      const {
        data: { text },
      } = await Tesseract.recognize(screenshotBuffer as Buffer, 'fra+eng', {
        logger: () => {},
      });

      this.logger.log(`OCR extracted ${text.length} characters`);
      return text;
    } catch (err) {
      this.logger.error('OCR extraction failed:', err.message);
      return '';
    }
  }

  /**
   * Parse BDC text to extract: numBC, startdate, enddate, reconduction
   */
  /**
   * Parse BDC text to extract: numBC, startdate, enddate, reconduction
   * Handles multi-page documents (avenant + bon de commande)
   */
  private parseBCText(text: string): {
    numBC: string;
    startdate: string;
    enddate: string;
    reconduction: boolean;
  } {
    const normalized = text.replace(/\r/g, '');
    const lower = _.deburr(normalized.toLowerCase());
    const linesNorm = normalized.split('\n');
    const linesLower = lower.split('\n');

    // ── Helper: extract date from a string ──
    const extractDate = (str: string): string | null => {
      const m = str.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
      if (m) {
        const d = m[1].padStart(2, '0');
        const mo = m[2].padStart(2, '0');
        let y = m[3];
        if (y.length === 2) y = '20' + y;
        return `${d}/${mo}/${y}`;
      }
      return null;
    };

    // ── Extract N° BDC ──
    // Priority 1: "Numéro de commande" (CGI style)
    // Priority 2: "N° de commande", "N° BDC"
    // Priority 3: "Ref" / "Référence"
    let numBC = '';
    // Search line by line for "numéro de commande" followed by a number on same or next line
    for (let i = 0; i < linesLower.length; i++) {
      if (linesLower[i].match(/num[ée]ro\s*(?:de\s*)?commande/)) {
        // Check same line for a number
        const sameLineNum = linesNorm[i].match(/commande\s*[:\s]*([0-9]{4,})/i);
        if (sameLineNum) { numBC = sameLineNum[1]; break; }
        // Check next line for a number
        if (i + 1 < linesNorm.length) {
          const nextLineNum = linesNorm[i + 1].match(/^\s*([0-9]{4,})/);
          if (nextLineNum) { numBC = nextLineNum[1]; break; }
        }
      }
    }
    // Fallback patterns
    const numPatterns = [
      /(?:commande)\s*[:\s]*([0-9]{5,})/i,
      /n[°o˚º]\s*(?:de\s*)?(?:commande|bdc|bon\s*de\s*commande)\s*[:\s]*([A-Za-z0-9\-\/_.]+)/i,
    ];
    for (const pattern of numPatterns) {
      const match = normalized.match(pattern);
      if (match?.[1] && match[1].length >= 3) {
        numBC = match[1].trim();
        break;
      }
    }
    // Fallback: look for "Ref" but only if no numBC found
    if (!numBC) {
      const refMatch = normalized.match(/ref(?:[ée]rence)?\s*[:\s]*([A-Za-z0-9\-\/_.]+)/i);
      if (refMatch?.[1] && refMatch[1].length >= 3) {
        numBC = refMatch[1].trim();
      }
    }

    // ── Extract dates with keyword matching ──
    let startdate = '';
    let enddate = '';

    const startKeywords = [
      'date de debut', 'date debut', 'debut de la prestation',
      'debut', 'demarrage', 'commencement', 'start date',
      'a compter du', 'prend effet', 'du ',
    ];
    const endKeywords = [
      'date de fin', 'date fin', 'fin de la prestation',
      'echeance', 'expiration', 'end date', 'terme',
    ];
    // Exclude false positives for "fin"
    const endExclusions = ['fin de mois', 'fin de mission'];

    linesLower.forEach((line, idx) => {
      const lineOrig = linesNorm[idx] || '';
      const date = extractDate(lineOrig);
      if (!date) return;

      const isStartLine = startKeywords.some((kw) => line.includes(kw));
      const isEndLine = endKeywords.some((kw) => line.includes(kw)) &&
        !endExclusions.some((ex) => line.includes(ex));

      // "Du DD/MM/YYYY au DD/MM/YYYY" pattern on same line
      const duAuMatch = lineOrig.match(
        /[Dd]u\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\s*au\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/,
      );
      if (duAuMatch && !startdate) {
        startdate = extractDate(duAuMatch[1]) || '';
        enddate = extractDate(duAuMatch[2]) || '';
        return;
      }

      if (isStartLine && !startdate) {
        startdate = date;
      } else if (isEndLine && !enddate) {
        enddate = date;
      }
    });

    // Fallback: collect all dates and use first two
    if (!startdate || !enddate) {
      const allDates: string[] = [];
      const globalDateRegex = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/g;
      let dm: RegExpExecArray | null;
      while ((dm = globalDateRegex.exec(normalized)) !== null) {
        const d = dm[1].padStart(2, '0');
        const mo = dm[2].padStart(2, '0');
        let y = dm[3];
        if (y.length === 2) y = '20' + y;
        // Only keep plausible dates (month 1-12, day 1-31)
        if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
          allDates.push(`${d}/${mo}/${y}`);
        }
      }
      if (!startdate && allDates.length >= 1) startdate = allDates[0];
      if (!enddate && allDates.length >= 2) enddate = allDates[1];
    }

    // ── Detect reconduction tacite ──
    const reconductionKeywords = [
      'reconduction tacite', 'tacite reconduction',
      'renouvellement automatique', 'renouvelable automatiquement',
      'reconduit automatiquement', 'reconduit tacitement',
      'renouvele de facon tacite', 'renouvele tacitement',
      'renouvellement tacite', 'renouvelable par tacite',
      'automatic renewal', 'tacit renewal',
      'duree indeterminee',
      'facon tacite', 'de maniere tacite',
    ];
    const reconduction = reconductionKeywords.some((kw) => lower.includes(kw));

    this.logger.log(
      `parseBCText result: numBC=${numBC}, start=${startdate}, end=${enddate}, reconduction=${reconduction}`,
    );

    return {
      numBC,
      startdate,
      enddate: reconduction ? 'NA' : enddate,
      reconduction,
    };
  }

  async deleteBC(id: string): Promise<BC[] | undefined> {
    const BC = await this.BCModule.findOneAndDelete({
      _id: id,
    });

    if (!BC) {
      throw new HttpException('BC Not Found ', HttpStatus.NOT_FOUND);
    } else {
      const finalBC = await this.BCModule.find().populate([
        {
          path: 'consultant',
          model: 'User',
          select: ['profileData'],
        },
        {
          path: 'entreprise',
          model: 'Company',
        },
      ]);
      return finalBC;
    }
  }

  async startCrone() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`00 00 * * 7`, async () => {
      const Bcs = await this.findAllBC();
      this.logger.verbose(
        `**************************************************************************************************************`,
      );
      this.logger.verbose(
        `RUNING CRONJOB BC SERVICE==== > ${moment().format('YYYY-MM-DD')}`,
      );

      const mailTemplate: any =
        await this.emailService.getconfigEmailBynameMailing('BC_NOTIF');

      const BcExp = Bcs.filter(
        (el) =>
          el?.enddate !== 'NA' &&
          moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).isValid() &&
          moment().isSameOrAfter(moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD'])) &&
          _.lowerCase(el.status) !== _.lowerCase('archived'),
      );

      const BcSoonExp = Bcs.filter(
        (el) =>
          el?.enddate !== 'NA' &&
          moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).isValid() &&
          Math.abs(
            Math.round(
              moment
                .duration(moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).diff(moment()))
                .asDays(),
            ),
          ) <= 6 &&
          moment(el?.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD']).isSameOrAfter(moment()) &&
          _.lowerCase(el.status) !== _.lowerCase('archived'),
      );
      if (!isEmpty(BcExp)) {
        await this.sendMailNotif(BcExp, mailTemplate, 'Liste des BDC expirés');
      }

      if (!isEmpty(BcSoonExp)) {
        await this.sendMailNotif(
          BcSoonExp,
          mailTemplate,
          'Liste des BDC  expirant bientôt',
        );
      }
    });

    this.schedulerRegistry.addCronJob('weeklyBC', job);
    job.start();
  }
}
