import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Cvtech, CvtechDocument } from './cvtech.schema';
import { CreateCvtechDTO } from './dtos/cvtech-dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import * as fs from 'fs';
import 'dotenv/config';
import * as pdf from 'pdf-parse';
import { isEmpty, isNil, isNaN } from 'lodash';
import * as _ from 'lodash';
import * as WordExtractor from 'word-extractor';
import { OfferDocument } from 'src/offer/offer.schema';
import * as Tesseract from 'tesseract.js';
import Poppler from 'node-poppler';
import puppeteer from 'puppeteer';
import 'dotenv/config';

@Injectable()
export class CvtechService {
  constructor(
    @InjectModel('Cvtech')
    private readonly CvtechModule: Model<CvtechDocument>,
    @InjectModel('Offer')
    private readonly OfferModel: Model<OfferDocument>,
  ) {}

  async updateCvtech(
    id: string,
    CreateCvtechDTO: CreateCvtechDTO,
  ): Promise<any> {
    const Cvtech = await this.CvtechModule.findById(id);

    if (Cvtech) {
      const newCvtech = await this.CvtechModule.findByIdAndUpdate(Cvtech._id, {
        first_name: CreateCvtechDTO?.first_name ?? Cvtech?.first_name,
        profile_image: CreateCvtechDTO?.profile_image ?? Cvtech?.profile_image,
        experiences_duration:
          CreateCvtechDTO?.experiences_duration ?? Cvtech?.experiences_duration,
        courses: CreateCvtechDTO?.courses ?? Cvtech?.courses,
        last_name: CreateCvtechDTO?.last_name ?? Cvtech?.last_name,
        email: CreateCvtechDTO?.email ?? Cvtech?.email,
        phone: CreateCvtechDTO?.phone ?? Cvtech?.phone,
        post: CreateCvtechDTO?.post ?? Cvtech?.post,
        categorie: CreateCvtechDTO?.categorie ?? Cvtech?.categorie,
        summary: CreateCvtechDTO?.summary ?? Cvtech?.summary,
        TJM: CreateCvtechDTO?.TJM ?? Cvtech?.TJM,
        experiences: CreateCvtechDTO?.experiences ?? Cvtech?.experiences,
        educations: CreateCvtechDTO?.educations ?? Cvtech?.educations,
        skills: CreateCvtechDTO?.skills ?? Cvtech?.skills,
        languages: CreateCvtechDTO?.languages ?? Cvtech?.languages,
        tasks: CreateCvtechDTO?.tasks ?? Cvtech?.tasks,
        compMetier: CreateCvtechDTO?.compMetier ?? Cvtech?.compMetier,
        skillsHaTag: CreateCvtechDTO?.skillsHaTag ?? Cvtech?.skillsHaTag,
        certifications:
          CreateCvtechDTO?.certifications ?? Cvtech?.certifications,
        status: CreateCvtechDTO?.status ?? Cvtech?.status,
        cvname: CreateCvtechDTO?.cvname ?? Cvtech?.cvname,
        type: CreateCvtechDTO?.type ?? Cvtech?.type,
        rate: CreateCvtechDTO?.rate ?? Cvtech?.rate,
        qualification: CreateCvtechDTO?.qualification ?? Cvtech?.qualification,
      });
      return newCvtech;
    } else {
      throw new HttpException('Cvtech Not exist', HttpStatus.NOT_FOUND);
    }
  }
  async updateCvTechQualif(id: string, qualificationId: string): Promise<any> {
    const Cvtech = await this.CvtechModule.findById(id);

    if (Cvtech) {
      const newCvtech = await this.CvtechModule.findByIdAndUpdate(Cvtech._id, {
        qualification: qualificationId,
      });
      return newCvtech;
    } else {
      throw new HttpException('Cvtech Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async addCvtech(createCvtechDTO: CreateCvtechDTO): Promise<any> {
    if (createCvtechDTO?.userId) {
      const OldCvtech = await this.CvtechModule.findOne({
        userId: createCvtechDTO?.userId,
      });

      if (!OldCvtech) {
        const newUser = await this.CvtechModule.create({
          ...createCvtechDTO,
        });

        return newUser.save();
      } else {
        const newUser = await this.CvtechModule.findByIdAndUpdate(
          OldCvtech._id,
          {
            ...createCvtechDTO,
          },
        );

        return newUser;
      }
    } else {
      const OldCvtech = await this.CvtechModule.findOne({
        email: createCvtechDTO?.email,
        first_name: createCvtechDTO?.first_name,
        last_name: createCvtechDTO?.last_name,
      });
      if (!OldCvtech) {
        const newUser = await this.CvtechModule.create({
          ...createCvtechDTO,
        });

        return newUser.save();
      } else {
        throw new HttpException('CV Exist !', HttpStatus.BAD_REQUEST);
      }
    }
  }

  async deleteCvtech(id: string): Promise<Cvtech | undefined> {
    const Cvtech = await this.CvtechModule.findOneAndDelete({ _id: id });
    if (!Cvtech) {
      throw new HttpException('Cvtech Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cvtech;
    }
  }

  async findCvtech(): Promise<any | undefined> {
    const Cvtech = await this.CvtechModule.find().populate([
      {
        path: 'userId',
        select: 'profileData',
      },
      {
        path: 'qualification',
        model: 'Qualifications',
        populate: {
          path: 'qualificatorId',
          model: 'User',
          select: 'profileData',
        },
      },
    ]);

    if (!Cvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cvtech;
    }
  }

  async Cvtechpdf(body: any): Promise<any | undefined> {
    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();

      await page.setContent(body.html);

      await page.pdf({
        path: process.env.UPLOAD_LOCATION + '/' + body.name + '.pdf',
        format: 'A4',
        printBackground: true,
      });
      // process.exit();

      await browser.close();
      return body.name + '.pdf';
    } catch (e) {
      return e;
    }
  }

  async findRecCv(offerId: string): Promise<any | undefined> {
    const Cvtech = await this.CvtechModule.find().populate([
      {
        path: 'userId',
        // select: [
        //   'profileData.header',
        //   'profileData.userAbout',
        //   'profileData.TJM',
        //   'profileData.role',
        //   'useTJM',
        // ],
      },
    ]);
    const offer = await this.OfferModel.findById(offerId);
    if (!Cvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      // Returns the compatibility percentage with 2 decimal places
      const listCvWithPer = [];

      // console.log('eeeeeeeeeeeeeee', Cvtech);
      Cvtech.map((e: any) => {
        const userSkillsSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.skills,
        );

        const userMainSkillsSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.userId?.mainSkills,
        );

        const userMobiliteSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.userId?.mobilites.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const userPostesSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.userId?.postes.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const userSecteursSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.userId?.secteurs.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const offerPostesSet = new Set(
          offer?.postes,
          // .toString()
          // .replace(/[^\w\s]/gi, ' ')
          // .toLocaleLowerCase()
          // .split(' '),
        );

        const offerSkillsSet = new Set(
          offer.requiredSkills
            .toString()
            .replace(/[^\w\s]/gi, ' ')
            .toLocaleLowerCase()
            .split(' '),
        );

        const offerSecteursSet = new Set(
          offer.secteurs,
          // .toString()
          // .replace(/[^\w\s]/gi, ' ')
          // .toLocaleLowerCase()
          // .split(' '),
        );

        const offerMobolitieSet = new Set(
          offer.address
            .toString()
            .replace(/[^\w\s]/gi, ' ')
            .toLocaleLowerCase()
            .split(' '),
        );

        const intersection = [...userSkillsSet].filter((skill: any) =>
          offerSkillsSet.has(skill),
        );

        const intersectionMain = [...userMainSkillsSet].filter((skill: any) =>
          offerSkillsSet.has(skill),
        );

        const compatibilityPercentage =
          (intersection.length / offerSkillsSet.size) * 100;
        const per = compatibilityPercentage.toFixed(2);

        const compatibilityPercentageMain =
          (intersectionMain.length / offerSkillsSet.size) * 100;
        const perMain = compatibilityPercentageMain.toFixed(2);

        const intersectionSecteurs = [...userSecteursSet].filter(
          (secteur: any) => offerSecteursSet.has(secteur),
        );

        const compatibilityPercentageSecteurs =
          (intersectionSecteurs.length / offerSecteursSet.size) * 100;
        const perSecteurs = compatibilityPercentageSecteurs.toFixed(2);

        const intersectionMobilite = [...userMobiliteSet].filter(
          (secteur: any) => offerMobolitieSet.has(secteur),
        );

        const compatibilityPercentageMobilite =
          (intersectionMobilite.length / offerMobolitieSet.size) * 100;
        const perMobilite = compatibilityPercentageMobilite.toFixed(2);

        const intersectionPost = [...userPostesSet].filter((secteur: any) =>
          offerPostesSet.has(secteur),
        );
        const compatibilityPercentagePost =
          (intersectionPost.length / offerPostesSet.size) * 100;
        const perPost = compatibilityPercentagePost.toFixed(2);

        listCvWithPer.push({
          cvInfo: e,
          intersection,
          intersectionMain,

          SkillsPer: Number(!isNaN(per || 0) ? per : 0 || 0),
          MainSkillsPer: Number(!isNaN(perMain || 0) ? perMain : 0),
          perPost: Number(!isNaN(perPost || 0) ? 0 : perPost),
          perMobilite: Number(!isNaN(perMobilite || 0) ? perMobilite : 0),
          perSecteurs: Number(!isNaN(perSecteurs || 0) ? perSecteurs : 0),

          avgScore:
            (Number(!isNaN(per || 0) ? per : 0 || 0) +
              Number(!isNaN(perMain || 0) ? perMain : 0) +
              Number(!isNaN(perPost || 0) ? 0 : perPost) +
              Number(!isNaN(perMobilite || 0) ? perMobilite : 0) +
              Number(!isNaN(perSecteurs || 0) ? perSecteurs : 0)) /
            5,
        });
      });

      const SortedCv = _.reverse(
        _.sortBy(listCvWithPer, (obj) => Number(obj?.SkillsPer || 0)),
      );

      if (SortedCv.length > 10) {
        return SortedCv.slice(0, 9);
      } else {
        return SortedCv;
      }
    }
  }

  async findCvtechById(id: string): Promise<any | undefined> {
    const Cvtech = await this.CvtechModule.findById({ _id: id });
    if (!Cvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cvtech;
    }
  }

  async findCvtechByUserId(id: string): Promise<any | undefined> {
    const Cvtech = await this.CvtechModule.findOne({ userId: id });
    if (!Cvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Cvtech;
    }
  }

  async getCVData(cvname: string): Promise<any | undefined> {
    let data;
    if (cvname.endsWith('docx') || cvname.endsWith('doc')) {
      const extractor = new WordExtractor();
      const doc = await extractor.extract(
        process.env.UPLOAD_LOCATION + '/' + cvname,
      );
      data = doc.getBody();
    } else if (cvname.endsWith('pdf')) {
      const dataBuffer = fs.readFileSync(
        process.env.UPLOAD_LOCATION + '/' + cvname,
      );

      data = await pdf(dataBuffer).then((data) => data.text);
    } else {
      throw new HttpException(
        'incompatible format',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }
    if (data.length < 20) {
      const file = process.env.UPLOAD_LOCATION + '/' + cvname;
      const poppler = process.platform === 'linux'
        ? new Poppler('/usr/bin')
        : new Poppler();

      const options = {
        firstPageToConvert: 1,
        lastPageToConvert: 2,
        pngFile: true,
      };
      const outputFile = `${process.env.UPLOAD_LOCATION}/itworks`;

      await poppler.pdfToCairo(file, outputFile, options); //to check error add const it return no error in case of success

      data = await Tesseract?.recognize(
        process.env.UPLOAD_LOCATION + '/itworks-1.png',
      ).then(async ({ data: { text } }) => {
        await fs.promises.unlink(
          process.env.UPLOAD_LOCATION + '/itworks-1.png',
        );
        return text;
      });
    }

    const extractEmails = (text: string) => {
      return text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi);
    };
    const extractPhone = (text: string) => {
      return text.match(/(?:[-+() ]*\d){10,13}/g);
    };
    const lines = data.split('\n');

    const keyWord = [
      { value: 'profile', key: 'PROFILE' },
      { value: 'profile', key: 'SUMMARY' },
      { value: 'profile', key: 'PROFIL' },
      { value: 'profile', key: 'AM A' },
      { value: 'profile', key: 'JE SUIS' },
      { value: 'skills', key: 'SKILLS' },
      { value: 'skills', key: 'SKILL' },
      { value: 'skills', key: 'COMPETENCE' },
      { value: 'skills', key: 'COMPETENCES' },
      { value: 'skills', key: '/' },
      { value: 'skills', key: '(' },
      { value: 'experience', key: 'PROFESSIONAL' },
      { value: 'experience', key: 'NALEXPERIENCE' }, //do not change !
      { value: 'experience', key: 'CAREER' },
      { value: 'experience', key: 'NALEXPERIENCES' }, //do not change !
      { value: 'experience', key: 'PROFESSIONNELLE' },
      { value: 'experience', key: 'FREELANCE' },
      { value: 'education', key: 'EDUCATION' },
      { value: 'education', key: 'ACADEMIQUE' },
      { value: 'certificates', key: 'CERTIFICATES' },
      { value: 'certificates', key: 'CERTIFICATS' },
      { value: 'languages', key: 'LANGUAGES' },
      { value: 'languages', key: 'LANGUES' },
    ];
    const obj: any = {};
    let i = 0;
    let mail;
    while (i < lines.length) {
      const line = _.upperCase(_.trim(_.deburr(lines[i])));
      if (!isEmpty(line) && !isNil(line)) {
        if (!isNil(extractEmails(lines[i]))) {
          mail = extractEmails(lines[i])[0];

          Object.assign(obj, { email: mail });
        }
        if (!isNil(extractPhone(lines[i]))) {
          Object.assign(obj, { phone: extractPhone(lines[i])[0] });
        }
        /* *************************************V1 was searching by first word *********************************** */
        // const array = line.split(' ');
        // const firstWord = _.upperCase(
        //   _.trim(_.deburr(line.split(' ')[0])),
        // ); //enhancement => we ca map the line to search for keyWord
        /* *************************************V1 was searching by first word *********************************** */

        const res = keyWord.find((el) => _.trim(line, ' ').includes(el.key));

        //Checkk if that line is a start of section
        if (res) {
          //&& !Object.keys(obj).find((key) => key === res.value)
          //start taking line by line until last line (another section appear)
          let j = i + 1;
          let data = '';
          if (lines[i].split(' ').length > 2) {
            lines[i]
              .split(' ')
              .slice(2, lines[i].split(' ').length)
              .forEach((word) => {
                data = data + word + ' ';
              });
          } else {
            data = '';
          }
          while (j < lines.length) {
            const linej = lines[j];
            /* *************************************V1 was searching by first word *********************************** */

            // const firstWordj = _.upperCase(
            //   _.trim(_.deburr(linej.split(' ')[0])),
            // ); //enhancement => we ca map the line to search for keyWord
            /* *************************************V1 was searching by first word *********************************** */

            const resj = keyWord.find((el) => linej.includes(el.key));
            if (resj) break;
            else {
              j = j + 1;
              data = data + linej;
            }
          }
          Object.assign(obj, {
            [res.value]:
              obj[res.value] !== 'undefined' && !isNil(obj[res.value])
                ? obj[res.value] + ' ' + data
                : data,
          });
        }
        i++;
      } else i++;
    }
    const nameKey = obj.email?.slice(
      1,
      obj.email?.indexOf('@') - 2 < 3 ? obj.email?.indexOf('@') - 2 : 3,
    );
    const nameLine = lines.find((ln) =>
      _.upperCase(_.trim(_.deburr(ln))).includes(
        _.upperCase(_.trim(_.deburr(nameKey))),
      ),
    );
    nameLine.split(' ').forEach((el) => {
      if (/^[a-zA-Z]+$/.test(el) && isNil(obj.firstname))
        Object.assign(obj, {
          firstname:
            el.length > 2 ? el : mail.substring(0, mail.lastIndexOf('@')),
        });
      else if (/^[a-zA-Z]+$/.test(el) && isNil(obj.lastname)) {
        Object.assign(obj, {
          lastname:
            el.length > 2 ? el : mail.substring(0, mail.lastIndexOf('@')),
        });
      }
    });
    const media: any = [];
    lines.forEach((ln) => {
      if (
        !isEmpty(
          ln.match(
            /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/,
          ),
        ) &&
        !isNil(ln)
      ) {
        media.push(
          ln.match(
            /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/,
          )[0],
        );
      }
    });

    Object.assign(obj, { media });

    return obj;
  }
  async getCVDataExt(buffer: Buffer): Promise<any | undefined> {
    const poppler = process.platform === 'linux'
      ? new Poppler('/usr/bin')
      : new Poppler();

    const options = {
      firstPageToConvert: 1,
      lastPageToConvert: 2,
      pngFile: true,
    };
    const outputFile = `${process.env.UPLOAD_LOCATION}/itworks`;

    await poppler.pdfToCairo(buffer, outputFile, options); //to check error add const it return no error in case of success
    const data1 = await Tesseract?.recognize(
      process.env.UPLOAD_LOCATION + '/itworks-1.png',
    ).then(async ({ data: { text } }) => {
      await fs.promises.unlink(process.env.UPLOAD_LOCATION + '/itworks-1.png');
      return text;
    });
    let data2;
    if (fs.existsSync(process.env.UPLOAD_LOCATION + '/itworks-2.png')) {
      data2 = await Tesseract?.recognize(
        process.env.UPLOAD_LOCATION + '/itworks-2.png',
      ).then(async ({ data: { text } }) => {
        await fs.promises.unlink(
          process.env.UPLOAD_LOCATION + '/itworks-2.png',
        );
        return text;
      });
    }
    return { data: data1 + '\n' + data2 };
  }
  async updateCvtechstatus(id: string, status: string): Promise<any> {
    let Cvtech = await this.CvtechModule.findById(id);

    if (Cvtech) {
      Cvtech = await this.CvtechModule.findByIdAndUpdate(Cvtech._id, {
        status: status || Cvtech.status,
      });

      return Cvtech;
    } else {
      throw new HttpException('Cv Not exist', HttpStatus.NOT_FOUND);
    }
  }
}
