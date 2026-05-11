import { Injectable, Logger } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './user.schema';
import { CreateUserDTO } from './dtos/create-user-dto';
import * as bcrypt from 'bcrypt';
import { HttpException, NotFoundException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import {
  ResetUserAdminPasswordDto,
  ResetUserPasswordDto,
} from './dtos/ResetUserPasswordDto';
import { isEmpty, isNil, forEach } from 'lodash';
import { CooptationDocument } from 'src/cooptation/cooptation.schema';
import * as moment from 'moment';
import { parRolesService } from './../parRoles/parRoles.service';
import { OfferDocument } from 'src/offer/offer.schema';
import { NavBookService } from 'src/navbookmarks/navbookmarks.service';
import { NotificationService } from '../notification/notification.service';
import * as _ from 'lodash';
import { GlobalVarService } from '../configuration/globalVariableSettings/globalVar.service';
import { UserModule } from './user.module';
import { CooptEngineModule } from './../coopt-engine/coopt-engine.module';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { JwtService } from '@nestjs/jwt';
import { abilityToString, encryptString } from 'src/utils';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import {
  shouldRunChangeStreamWatchers,
  shouldRunCronJobs,
} from '../common/runtime/run-modes';
import { BCSchemaDocument } from 'src/configuration/BC/BC.schema';
import { CvtechDocument } from 'src/CvTech/cvtech.schema';
import { CraConfigService } from 'src/configuration/CRAconfig/craConfig.service';
import { CompanyDocument } from 'src/company/company.Schema';
import { legalDocDocument } from 'src/legalDoc/legalDoc.schema';
import { ParListService } from 'src/configuration/parListSelect/parList.service';
import { CompteResDocument } from 'src/compteResultat/compte-res.schema';
import { QualificationsService } from 'src/qualification/qualification.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class UserService {
  constructor(
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('cooptation')
    private readonly CooptationModule: Model<CooptationDocument>,
    @InjectModel('Offer')
    private readonly OfferModule: Model<OfferDocument>,
    @InjectModel('CompteRes')
    private readonly CompteResService: Model<CompteResDocument>,
    private readonly parRolesService: parRolesService,
    private readonly NavBookService: NavBookService,
    private readonly GlobalVarService: GlobalVarService,
    private readonly SocketGateway: SocketGateway,
    private readonly jwtService: JwtService,
    private readonly CraConfigService: CraConfigService,
    private readonly parListService: ParListService,
    private readonly qualificationsService: QualificationsService,

    @InjectModel('legalDoc')
    private readonly legalDocModule: Model<legalDocDocument>,

    @InjectModel('BC')
    private readonly BCModule: Model<BCSchemaDocument>,

    @InjectModel('Cvtech')
    private readonly CvtechModule: Model<CvtechDocument>,

    @InjectModel('Company')
    private readonly CompanyModel: Model<CompanyDocument>,

    private readonly notificationService: NotificationService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private readonly schedulerRegistry = new SchedulerRegistry();
  private readonly logger = new Logger();

  async findRecOffer(offerId: string): Promise<any | undefined> {
    const Cvtech = await this.userModel.find();
    const offer = await this.OfferModule.findById(offerId);
    if (!Cvtech) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      // Returns the compatibility percentage with 2 decimal places
      const listCvWithPer = [];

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
          e?.mainSkills,
        );

        const userMobiliteSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.mobilites.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const userPostesSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.postes.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const userSecteursSet = new Set(
          // e.skills
          //   .toLocaleLowerCase()
          //   .replace(/[^\w\s]/gi, ' ')
          //   .split(' '),
          e?.secteurs.map((elm) =>
            elm.toLocaleLowerCase().replace(/[^\w\s]/gi, ' '),
          ),
        );

        const offerPostesSet = new Set(
          offer.postes,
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
          SkillsPer: Number(per).toFixed(2),
          intersection,
          intersectionMain,
          MainSkillsPer: Number(perMain).toFixed(2),

          perPost: Number(perPost).toFixed(2),
          perMobilite: Number(perMobilite).toFixed(2),
          perSecteurs: Number(perSecteurs).toFixed(2),

          avgScore: Number(
            (Number(per) +
              Number(perMain) +
              Number(perPost) +
              Number(perMobilite) +
              Number(perSecteurs)) /
              5,
          ).toFixed(2),
        });
      });

      const SortedCv = _.reverse(
        _.sortBy(listCvWithPer, (obj) => Number(obj.avgScore)),
      );

      if (SortedCv.length > 10) {
        return SortedCv.slice(0, 9).filter((el) => Number(el.avgScore) > 0);
      } else {
        return SortedCv.filter((el) => Number(el.avgScore) > 0);
      }
    }
  }

  async startWatching() {
    if (!shouldRunChangeStreamWatchers()) return;
    this.userModel
      .watch<UserDocument>([], {
        fullDocument: 'updateLookup', // get full document after action
      })
      .on('change', (e: any) => {
        if (e.operationType === 'update') {
          if (Object.keys(e.updateDescription.updatedFields)[0] === 'isOnline')
            this.SocketGateway.sendFromServerToClient(
              {
                userId: e.fullDocument._id,
                isOnline: e.updateDescription.updatedFields.isOnline,
              },
              'isOnline',
            );
        }
      });
  }

  generatePassword() {
    // Define the character set to use for the password.
    const characters =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    // Generate a random password of 16 characters.
    let password = '';
    for (let i = 0; i < 16; i++) {
      password += characters.charAt(
        Math.floor(Math.random() * characters.length),
      );
    }

    // Return the password.
    return password;
  }

  async addUser(createUserDTO: any): Promise<any> {
    const email = createUserDTO?.profileData?.userAbout?.email;

    const OldUser = await this.userModel.find({
      'profileData.userAbout.email': email,
    });

    const OldUserName = await this.userModel.find({
      'profileData.header.username':
        createUserDTO?.profileData?.header.username,
    });

    if (!OldUser[0] && !OldUserName[0]) {
      try {
        const newUser = await this.userModel.create({
          ...createUserDTO,
          factType: isEmpty(createUserDTO?.factType)
            ? 'manual'
            : createUserDTO?.factType,

          genre: createUserDTO?.genre,
          dateOfbirth: createUserDTO?.dateOfbirth,

          jobStatus: isEmpty(createUserDTO?.jobStatus)
            ? 'other'
            : createUserDTO?.jobStatus,
          jobType: isEmpty(createUserDTO?.jobType)
            ? 'other'
            : createUserDTO?.jobType,
          structure:
            !isNil(createUserDTO?.structure) &&
            !isEmpty(createUserDTO?.structure) &&
            mongoose.isValidObjectId(createUserDTO?.structure)
              ? createUserDTO?.structure
              : null,
        });
        newUser.password = await bcrypt.hash(newUser.password, 10);
        newUser.save();

        await this.NavBookService.addFavorite({
          userId: newUser._id,
          NavObj: [],
        });

        return newUser;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'Email or UserName already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async addFileUser(createUserDTO: any): Promise<any | undefined> {
    const email = createUserDTO?.profileData?.userAbout?.email;

    const OldUser = await this.userModel.find({
      'profileData.userAbout.email': email,
    });

    const OldUserName = await this.userModel.find({
      'profileData.header.username':
        createUserDTO?.profileData?.header.username,
    });

    if (!OldUser[0] && !OldUserName[0]) {
      try {
        const newUser = await this.userModel.create({
          ...createUserDTO,
          structure:
            !isNil(createUserDTO?.structure) &&
            !isEmpty(createUserDTO?.structure) &&
            mongoose.isValidObjectId(createUserDTO?.structure)
              ? createUserDTO?.structure
              : null,
        });
        newUser.password = await bcrypt.hash(newUser.password, 10);
        newUser.save();

        await this.NavBookService.addFavorite({
          userId: newUser._id,
          NavObj: [],
        });

        // Recalcul dashboard si le consultant entre dans un pool de marge réelle
        const margeTypes = ['portage', 'freelance', 'CDI'];
        if (margeTypes.includes(newUser.jobType)) {
          this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
        }

        return newUser;
      } catch (err) {}
    } else {
    }
  }

  async addListeUsers(users: any): Promise<any> {
    if (users) {
      let UsersValid = [];
      const arrayOfPromiseToCheckUser = [];
      for (const raw of users.slice(1) ?? []) {
        // Mapper labels français → champs internes (supporte aussi les anciennes clés anglaises)
        const data = {
          username: raw['Nom et Prénom'] || raw['Nom et Prenom'] || raw?.username || '',
          email: raw['Email'] || raw?.email || '',
          contact: raw['Contact'] || raw?.contact || '',
          designation: raw['Désignation'] || raw['Designation'] || raw?.designation || '',
          genre: raw['Genre'] || raw?.genre || '',
          dateOfbirth: raw['Date de naissance'] || raw?.dateOfbirth || '',
          dateOfStart: raw['Date de début'] || raw['Date de debut'] || raw?.dateOfStart || '',
          dateOfEnd: raw['Date de fin'] || raw?.dateOfEnd || '',
          jobStatus: raw['Statut du contrat'] || raw?.jobStatus || 'portage',
          jobType: raw['Type de mission'] || raw?.jobType || 'classic',
          factType: raw['Type de facturation'] || raw?.factType || 'manual',
          role: raw['Rôle'] || raw['Role'] || raw?.role || 'member',
          TJM: raw['TJM'] || raw?.TJM || '0',
          purchasingTJM: raw['TJM Achat'] || raw?.purchasingTJM || '0',
          factTJM: raw['TJM Vente'] || raw?.factTJM || '0',
          client: raw['Client'] || raw?.client || '',
          finalClient: raw['Client final'] || raw?.finalClient || '',
          structure: raw['Fournisseur'] || raw?.structure || '',
          adresse: raw['Adresse'] || raw?.adresse || '',
          ville: raw['Ville'] || raw?.ville || '',
          pays: raw['Pays'] || raw?.pays || '',
          code_postale: raw['Code postal'] || raw?.code_postale || '',
          operationnelContact: raw['Contact opérationnel'] || raw['Contact operationnel'] || raw?.operationnelContact || '',
          nameOperationnelContact: raw['Nom contact opérationnel'] || raw['Nom contact operationnel'] || raw?.nameOperationnelContact || '',
        };

        const role = data.role;
        const tjm = String(data.TJM || '0');
        const user = {
          profileData: {
            header: {
              avatar: '',
              username: data.username,
              designation: data.designation,
              coverImg: '',
              contact: data.contact,
            },
            userAbout: {
              about: '',
              joined: '',
              lives: data.adresse || 'NONE',
              code_postale: String(data.code_postale || ''),
              pays: data.pays,
              ville: data.ville,
              website: '',
              email: data.email,
            },
            cvfile: '',
            landingurl: '/',
            role,
            roleLabel: role,
            TJM: tjm,
            factTJM: String(data.factTJM || tjm),
          },
          client: isEmpty(data.client) ? '' : data.client,
          password: this.generatePassword(),
          linkedUsers: [],
          admin: null,
          firstLogin: false,
          changePass: false,
          structure: isEmpty(data.structure) ? '' : data.structure,
          factType: data.factType,
          jobStatus: data.jobStatus,
          jobType: data.jobType,
          genre: data.genre,
          dateOfbirth: data.dateOfbirth,
          dateOfStart: data.dateOfStart,
          dateOfEnd: data.dateOfEnd,
          purchasingTJM: String(data.purchasingTJM || '0'),
          factTJM: String(data.factTJM || tjm),
          finalClient: data.finalClient,
          operationnelContact: data.operationnelContact,
          nameOperationnelContact: data.nameOperationnelContact,
        };
        arrayOfPromiseToCheckUser.push(this.addFileUser(user));
      }

      await Promise.all(arrayOfPromiseToCheckUser)
        .then((list) => {
          UsersValid = _.compact(list);
        })
        .catch((err) => {
          throw new HttpException('No Data !', HttpStatus.BAD_REQUEST);
        });
      return UsersValid;
    } else {
      throw new HttpException('No Data !', HttpStatus.BAD_REQUEST);
    }
  }

  async addUserCandidat(
    createUserDTO: CreateUserDTO,
    id: string,
    offerid: string,
    trustrate: string,
    cooptationId: string,
    primeProfile: string,
  ): Promise<any> {
    const email = createUserDTO?.profileData?.userAbout?.email;

    const OldUser = await this.userModel.findOne({
      'profileData.userAbout.email': email,
    });

    const OldUserName = await this.userModel.findOne({
      'profileData.header.username':
        createUserDTO?.profileData?.header?.username,
    });

    if (!OldUser && !OldUserName) {
      try {
        const newUser = await this.userModel.create({
          ...createUserDTO,
          structure:
            !isNil(createUserDTO?.structure) &&
            !isEmpty(createUserDTO?.structure) &&
            mongoose.isValidObjectId(createUserDTO?.structure)
              ? createUserDTO?.structure
              : null,
        });
        newUser.password = await bcrypt.hash(newUser?.password, 10);
        newUser.save();

        // like user to member
        const member = await this.userModel.findById(id);
        member.linkedUsers.push(newUser._id);
        member.save();

        const currentMemberScore = await this.calculateScoreCoopt(id);

        //UpdateStatus cooptation
        const cooptation = await this.CooptationModule.findByIdAndUpdate(
          cooptationId,
          {
            member: id,
            candidat: newUser._id,
            cvs: null,
            trustrate,
            status: 'inprogress',
            primeProfile: primeProfile,
            memberSkills: createUserDTO.memberSkills,
            currentMemberScore: `${currentMemberScore.score}`,
          },
        );

        const notifMember = {
          avatarIcon: 'UserPlus',
          color: 'light-info',
          avatarContent: '',
          img: '',
          link: '',
          type: 'User',
          title: 'New Linked User',
          subtitle: 'New Linked User waiting to be Member',
        };
        await this.notificationService.addNotif(id, notifMember);

        //Update Offer It no Closed
        const offer = await this.OfferModule.findById(cooptation.offer);

        const SkillsSubmited = [];

        if (offer && offer.status != 'CLOSED') {
          if (offer.SkillsSubmited.length === 0) {
            offer.requiredSkills.map((el) => {
              SkillsSubmited.push({
                skill: el,
                nbr: 1,
              });
            });
          } else {
            offer.SkillsSubmited.map((el) => {
              SkillsSubmited.push({
                skill: el.skill,
                nbr: el.nbr + (newUser?.skills?.includes(el.skill) ? 1 : 0),
              });
            });
          }
          await this.OfferModule.findByIdAndUpdate(offer._id, {
            applynbr: offer.applynbr + 1,
            SkillsSubmited,
          });
        }

        await this.NavBookService.addFavorite({
          userId: newUser._id,
          NavObj: [],
        });

        return newUser;
      } catch (err) {
        throw new HttpException(`Error: ${err}`, HttpStatus.BAD_REQUEST);
      }
    } else {
      throw new HttpException(
        'Email or UserName already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async updateCooptationstatus(
    memberId: string,
    cooptationId: string,
    status: string,
  ): Promise<any> {
    const currentMemberScore = await this.calculateScoreCoopt(memberId);
    // const user = await this.userModel.findById(memberId);
    // if (user.profileData.role !== 'superadmin' || status !== 'rejected') {
    //   const role = await this.parRolesService.findRole('member');
    //   const ability = [];
    //   role.ability.map((e: any) => {
    //     ability.push({
    //       _id: e._id,
    //       action: e.action,
    //       subject: e.subject,
    //       status: e.status,
    //     });
    //   });

    //   await this.userModel.findByIdAndUpdate(memberId, {
    //     role: 'member',
    //     ability,
    //     availability: 'Working',
    //     'profileData.role': 'member',
    //   });
    // }

    //UpdateStatus cooptation
    const cooptation = await this.CooptationModule.findByIdAndUpdate(
      cooptationId,
      {
        status,
        currentMemberScore: `${currentMemberScore.score}`,
      },
    );
    return cooptation;
  }
  async updateCooptationtrastRate(
    cooptationId: string,
    newRate: string,
  ): Promise<any> {
    //UpdateStatus cooptation
    const cooptation = await this.CooptationModule.findByIdAndUpdate(
      cooptationId,
      {
        trustrate: newRate,
      },
    );
    return cooptation;
  }

  async AssignQualificator(id: string, qualificatorId: string): Promise<any> {
    //UpdateStatus cooptation
    const user = await this.userModel.findByIdAndUpdate(id, {
      qualificatorId: qualificatorId,
    });

    // add on qualificator:
    const qualifications = await this.qualificationsService.addqualification({
      userId: id,
      applicationId: null,
      qualificatorId: qualificatorId,
      cooptationId: null,
      qualificationResult: [],
    });

    return { user, qualifications };
  }
  async viewProfile(id: string, view: string): Promise<any> {
    //UpdateStatus cooptation
    const user = await this.userModel.findById(id);
    const userView = await this.userModel.findById(view);

    if (user) {
      const newListOfViews = [
        ...user.ListViews,
        {
          user: userView.profileData.header.username,
        },
      ];
      await this.userModel.findByIdAndUpdate(id, {
        ListViews: newListOfViews,
      });

      const notifMember = {
        avatarIcon: 'UserPlus',
        color: 'light-info',
        avatarContent: '',
        img: '',
        link: '',
        type: 'User',
        title: `${userView.profileData.header.username} ${userView.profileData.header?.designation} a consulté votre profile`,
        subtitle: `${userView.profileData.header.username} ${userView.profileData.header?.designation} a consulté votre profile`,
      };
      await this.notificationService.addNotif(id, notifMember);
    }

    return user;
  }

  async updateEndOffer(UserId: string, endOffer: string): Promise<any> {
    //UpdateStatus cooptation
    const user = await this.userModel.findByIdAndUpdate(UserId, {
      'profileData.endOffer': endOffer,
      'profileData.restricted': true,
    });

    const notifMember = {
      avatarIcon: 'UserPlus',
      color: 'light-info',
      avatarContent: '',
      img: '',
      link: '',
      type: 'User',
      title: 'Your Offer expired ',
      subtitle: 'Please Submit your worked days',
    };
    await this.notificationService.addNotif(UserId, notifMember);
    return user;
  }

  async updateUserTJM(id: string, TJM: string): Promise<any> {
    const user = await this.userModel.findByIdAndUpdate(id, {
      'profileData.TJM': TJM,
      useTJM: false,
    });
    this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
    return user;
  }

  async updateUserCRAPreviousRequest(id: string, val: boolean): Promise<any> {
    const user = await this.userModel.findByIdAndUpdate(id, {
      previousCRA: val,
    });
    return user;
  }

  async updateOnboardingStep(id: string, stepId: string): Promise<any> {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { $addToSet: { onboardingSteps: stepId } },
      { new: true },
    ).lean();
    return user;
  }

  async recalculateAllOnboarding(): Promise<any> {
    const STEPS_BY_ROLE = {
      member: ['craConfig', 'cooptEngineConfig', 'VariableDePaixConfig', 'BonCommande'],
      candidatMember: ['craConfig', 'cooptEngineConfig'],
      admin: ['craConfig', 'VariableDePaixConfig'],
      superadmin: ['craConfig', 'VariableDePaixConfig'],
      guest: ['cooptEngineConfig'],
      companyAdmin: [],
      candidatAdmin: [],
      companyPartner: [],
      companyMember: [],
      companyCandidat: [],
    };

    // ── 1. Charger les données pour détecter les steps complétés
    // Accès direct aux collections MongoDB (pas besoin d'importer les modules)
    const db = this.userModel.db.db;

    // BDC valides
    const nonArchivedBCs = await db.collection('bcs')
      .find({ status: { $ne: 'Archived' } })
      .project({ consultant: 1, enddate: 1 })
      .toArray();
    const validBCs = nonArchivedBCs.filter((bc: any) => {
      if (!bc.enddate || bc.enddate === 'NA' || _.isEmpty(bc.enddate)) return true;
      const endM = moment(bc.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY']);
      if (!endM.isValid()) return true;
      return endM.diff(moment(), 'days') > 0;
    });
    const usersWithBc = new Set(
      validBCs.map((bc: any) => bc.consultant?.toString()),
    );

    // CRA configs par user
    const craConfigs = await db.collection('craconfigs')
      .find({}).project({ userId: 1 }).toArray();
    const usersWithCraConfig = new Set(
      craConfigs.map((c: any) => c.userId?.toString()),
    );

    // Coopt engines par user
    const cooptEngines = await db.collection('cooptengines')
      .find({}).project({ userId: 1 }).toArray();
    const usersWithCooptEngine = new Set(
      cooptEngines.map((c: any) => c.userId?.toString()),
    );

    // Variable de paie par user
    const vps = await db.collection('variabledepaies')
      .find({}).project({ user: 1 }).toArray();
    const usersWithVp = new Set(
      vps.map((v: any) => v.user?.toString()),
    );

    // ── 2. Charger tous les users et recalculer
    const allUsers = await this.userModel.find({}).lean();
    const bulkOps = [];
    let updated = 0;
    let stepsDetected = 0;

    for (const user of allUsers) {
      const role = (user as any)?.profileData?.role ?? 'member';
      const stepIds = STEPS_BY_ROLE[role] ?? STEPS_BY_ROLE['member'];
      if (stepIds.length === 0) continue;

      const userId = user._id?.toString();
      const currentSteps: string[] = (user as any)?.onboardingSteps || [];
      const detectedSteps = new Set(currentSteps);

      // Auto-détection des steps complétés
      if (stepIds.includes('craConfig') && usersWithCraConfig.has(userId) && !detectedSteps.has('craConfig')) {
        detectedSteps.add('craConfig');
        stepsDetected++;
      }
      if (stepIds.includes('cooptEngineConfig') && usersWithCooptEngine.has(userId) && !detectedSteps.has('cooptEngineConfig')) {
        detectedSteps.add('cooptEngineConfig');
        stepsDetected++;
      }
      if (stepIds.includes('VariableDePaixConfig') && usersWithVp.has(userId) && !detectedSteps.has('VariableDePaixConfig')) {
        detectedSteps.add('VariableDePaixConfig');
        stepsDetected++;
      }
      if (stepIds.includes('BonCommande') && usersWithBc.has(userId) && !detectedSteps.has('BonCommande')) {
        detectedSteps.add('BonCommande');
        stepsDetected++;
      }

      // Calculer le pourcentage
      const hasBc = usersWithBc.has(userId);
      const effectiveCompleted = [...detectedSteps].filter(
        (s: string) => stepIds.includes(s) && (s !== 'BonCommande' || hasBc),
      ).length;
      const pct = Math.round((effectiveCompleted / stepIds.length) * 100);

      const newStepsArray = [...detectedSteps];
      const stepsChanged = newStepsArray.length !== currentSteps.length ||
        !newStepsArray.every((s) => currentSteps.includes(s));
      const pctChanged = (user as any)?.onboardingPct !== pct;

      if (stepsChanged || pctChanged) {
        bulkOps.push({
          updateOne: {
            filter: { _id: user._id },
            update: {
              $set: {
                onboardingSteps: newStepsArray,
                onboardingPct: pct,
              },
            },
          },
        });
        updated++;
      }
    }

    if (bulkOps.length > 0) {
      await this.userModel.bulkWrite(bulkOps);
    }

    return {
      total: allUsers.length,
      updated,
      stepsDetected,
      message: `${updated} utilisateurs mis à jour sur ${allUsers.length} (${stepsDetected} steps auto-détectés)`,
    };
  }

  async UpdateUserRGPD(id: string): Promise<any> {
    const user = await this.userModel.findByIdAndUpdate(id, {
      firstLogin: true,
    });
    return user;
  }

  async updateUserrestricted(
    userId: string,
    restricted: boolean,
  ): Promise<any> {
    await this.userModel.findByIdAndUpdate(userId, {
      'profileData.restricted': restricted,
      'profileData.TJM': '0',
    });
    this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
  }

  async updateuserprofile(
    id: string,
    createUserDTO: CreateUserDTO,
  ): Promise<any> {
    const user = await this.userModel.findById(id);
    if (user) {
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        'profileData.userAbout.email':
          createUserDTO?.profileData?.userAbout?.email ||
          user.profileData.userAbout?.email,
        'profileData.landingurl':
          createUserDTO?.profileData?.landingurl || user.profileData.landingurl,
        'profileData.header.username':
          createUserDTO?.profileData?.header?.username ||
          user.profileData.header?.username,
        'profileData.header.avatar':
          createUserDTO?.profileData?.header?.avatar ||
          user.profileData.header?.avatar,
        'profileData.cvfile': isNil(createUserDTO?.profileData?.cvfile)
          ? user.profileData?.cvfile
          : createUserDTO?.profileData?.cvfile,
        'profileData.header.contact':
          createUserDTO?.profileData.header?.contact ||
          user.profileData.header?.contact,
        'profileData.header.designation':
          createUserDTO?.profileData.header?.designation ||
          user.profileData.header?.designation,
        'profileData.header.coverImg':
          createUserDTO?.profileData.header?.coverImg ||
          user.profileData.header?.coverImg,
        'profileData.userAbout.about':
          createUserDTO?.profileData?.userAbout?.about ||
          user.profileData.userAbout?.about,
        'profileData.userAbout.joined':
          createUserDTO?.profileData?.userAbout?.joined ||
          user.profileData.userAbout?.joined,
        'profileData.userAbout.lives':
          createUserDTO?.profileData?.userAbout?.lives ||
          user.profileData.userAbout?.lives,

        'profileData.userAbout.code_postale':
          createUserDTO?.profileData?.userAbout?.code_postale ||
          user.profileData.userAbout?.code_postale,

        'profileData.userAbout.pays':
          createUserDTO?.profileData?.userAbout?.pays ||
          user.profileData.userAbout?.pays,

        'profileData.userAbout.ville':
          createUserDTO?.profileData?.userAbout?.ville ||
          user.profileData.userAbout?.ville,

        'profileData.userAbout.website':
          createUserDTO?.profileData?.userAbout?.website ||
          user.profileData.userAbout?.website,
        client: createUserDTO.client || user.client,
        'profileData.TJM':
          createUserDTO?.profileData?.TJM || user.profileData.TJM,
        skills: createUserDTO?.skills || user.skills,

        postes: createUserDTO?.postes || user.postes,
        secteurs: createUserDTO?.secteurs || user.secteurs,
        mobilites: createUserDTO?.mobilites || user.mobilites,

        mainSkills: createUserDTO?.mainSkills || user.mainSkills,
        availability: createUserDTO?.availability || user.availability,
        jobType: createUserDTO?.jobType || user.jobType,
        purchasingTJM: createUserDTO?.purchasingTJM || user.purchasingTJM,
        factTJM: createUserDTO?.factTJM || user.factTJM,
        jobStatus: createUserDTO?.jobStatus || user.jobStatus,
        dateOfEnd: createUserDTO?.dateOfEnd || user.dateOfEnd,
        dateOfStart: createUserDTO?.dateOfStart || user.dateOfStart,
        factType: createUserDTO?.factType || user.factType,
        operationnelContact:
          createUserDTO?.operationnelContact || user.operationnelContact,
        nameOperationnelContact:
          createUserDTO?.nameOperationnelContact ||
          user.nameOperationnelContact,
        finalClient: createUserDTO?.finalClient || user.finalClient,
      });

      this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateuser(id: string, createUserDTO: CreateUserDTO): Promise<any> {
    const user = await this.userModel.findById(id);
    if (user) {
      const email = createUserDTO?.profileData?.userAbout?.email;
      const OldUser = await this.userModel.find({
        'profileData.userAbout.email': email,
      });

      // erase all compteRes if userChanged to portage
      if (
        OldUser[0] &&
        OldUser[0]?.jobStatus === 'CDI' &&
        createUserDTO?.jobStatus === 'portage'
      ) {
        await this.CompteResService.deleteMany({ matricule: id });
      }

      if (!OldUser[0] || email === user.profileData.userAbout.email) {
        const newpassword = await bcrypt.hash(
          createUserDTO?.password ?? '',
          10,
        );
        if (!isEmpty(createUserDTO.client) && !isNil(createUserDTO.client)) {
          // update craConfig
          await this.CraConfigService.updatecraConfigClientByUSerId(
            id,
            createUserDTO.client,
          );
        }
        const newUser = await this.userModel.findByIdAndUpdate(user._id, {
          'profileData.userAbout.email':
            createUserDTO?.profileData?.userAbout?.email ||
            user.profileData.userAbout?.email,
          'profileData.landingurl':
            createUserDTO?.profileData?.landingurl ||
            user.profileData.landingurl,
          'profileData.header.username':
            createUserDTO?.profileData?.header?.username ||
            user.profileData.header?.username,
          'profileData.header.contact':
            createUserDTO?.profileData.header?.contact ||
            user.profileData.header?.contact,
          'profileData.header.designation':
            createUserDTO?.profileData.header?.designation ||
            user.profileData.header?.designation,
          'profileData.userAbout.lives':
            createUserDTO?.profileData?.userAbout?.lives ||
            user.profileData.userAbout?.lives,

          'profileData.userAbout.code_postale':
            createUserDTO?.profileData?.userAbout?.code_postale ||
            user.profileData.userAbout?.code_postale,

          'profileData.userAbout.pays':
            createUserDTO?.profileData?.userAbout?.pays ||
            user.profileData.userAbout?.pays,

          'profileData.userAbout.ville':
            createUserDTO?.profileData?.userAbout?.ville ||
            user.profileData.userAbout?.ville,

          ability: createUserDTO?.ability || user.ability,
          client: createUserDTO.client || user.client,
          'profileData.role':
            createUserDTO?.profileData?.role || user.profileData.role,
          'profileData.roleLabel':
            createUserDTO?.profileData.roleLabel || user.profileData.roleLabel,
          'profileData.TJM':
            createUserDTO?.profileData?.TJM || user.profileData.TJM,
          skills: createUserDTO?.skills || user.skills,

          postes: createUserDTO?.postes || user.postes,
          secteurs: createUserDTO?.secteurs || user.secteurs,
          mobilites: createUserDTO?.mobilites || user.mobilites,

          mainSkills: createUserDTO?.mainSkills || user.mainSkills,

          availability: createUserDTO?.availability || user.availability,
          factTJM: createUserDTO?.factTJM || user.factTJM,
          jobType: createUserDTO?.jobType || user.jobType,
          purchasingTJM: createUserDTO?.purchasingTJM || user.purchasingTJM,
          jobStatus: createUserDTO?.jobStatus || user.jobStatus,
          firstLogin: false,
          changePass: false,
          password:
            createUserDTO.profileData.userAbout.email ===
            user.profileData.userAbout.email
              ? user.password
              : newpassword,
          dateOfEnd: createUserDTO?.dateOfEnd || user.dateOfEnd,
          dateOfStart: createUserDTO?.dateOfStart || user.dateOfStart,
          structure: createUserDTO?.structure || user.structure,
          factType: createUserDTO?.factType || user.factType,
          genre: createUserDTO?.genre || user.genre,
          dateOfbirth: createUserDTO?.dateOfbirth || user.dateOfbirth,
          operationnelContact:
            createUserDTO?.operationnelContact || user.operationnelContact,
          nameOperationnelContact:
            createUserDTO?.nameOperationnelContact ||
            user.nameOperationnelContact,
          finalClient: createUserDTO?.finalClient || user.finalClient,
        });
        this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
        return newUser;
      }
      throw new HttpException(
        'Email Or UserName Exist',
        HttpStatus.BAD_REQUEST,
      );
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }
  async updateuserTJM(id: string, TJM: string): Promise<any> {
    const user = await this.userModel.findById(id);
    if (user) {
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        'profileData.TJM': TJM || user.profileData.TJM,
      });
      this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async updateCondidat(id: string, cooptationId: string): Promise<any> {
    const user = await this.userModel.findById(id);
    const extcoopt = await this.CooptationModule.findById(
      cooptationId,
    ).populate({ path: 'offer' });
    if (user) {
      const role = await this.parRolesService.findRole('member');
      const ability = [];
      role.ability.map((e: any) => {
        ability.push({
          _id: e._id,
          action: e.action,
          subject: e.subject,
          status: e.status,
        });
      });
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        ability: ability || user.ability,
        availability: 'Working',
        'profileData.role': 'member',
        'profileData.TJM': '0',
      });

      const cooptation = await this.CooptationModule.findByIdAndUpdate(
        cooptationId,
        {
          status: 'accepted',
        },
      );

      const notifMember = {
        avatarIcon: 'UserPlus',
        color: 'light-info',
        link: '',
        type: 'User',
        avatarContent: '',
        img: '',
        title: 'New Member Confirmed To Your Tree',
        subtitle: 'New Member Confirmed To Your Tree',
      };

      await this.notificationService.addNotif(String(extcoopt.member), notifMember);

      //Update Offer It no Closed
      const offer = await this.OfferModule.findById(cooptation.offer);
      if (offer && offer.status !== 'CLOSED') {
        await this.OfferModule.findByIdAndUpdate(offer._id, {
          applyAccnbr: offer.applyAccnbr + 1,
        });
      }

      const Newoffer = await this.OfferModule.findById(cooptation.offer);

      if (Newoffer && Newoffer.applyAccnbr == Newoffer.maxAccUser) {
        await this.OfferModule.findByIdAndUpdate(Newoffer._id, {
          status: 'CLOSED',
        });
      }

      this.eventEmitter.emit('dashboard.refresh', { month: moment().format('YYYY-MM') });
      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async activate(id: string): Promise<any> {
    const user = await this.userModel.findById(id);
    if (user) {
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        status: 'active',
      });

      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async requestMember(id: string, type: string): Promise<any> {
    const user = await this.userModel.findById(id);
    if (type === 'candidatAdmin') {
      const notifMember = {
        avatarIcon: 'UserPlus',
        color: 'light-info',
        link: '',
        type: 'User',
        avatarContent: '',
        img: '',
        title: 'New Request to br Member ',
        subtitle:
          'New Request to br Member from ' +
          user?.profileData?.header?.username,
      };

      const adminList = await this.findadminUser();
      const arrayOfPromiseToNafication = [];
      adminList.forEach((el: any) => {
        arrayOfPromiseToNafication.push(this.notificationService.addNotif(el._id.toString(), notifMember));
      });
      await Promise.all(arrayOfPromiseToNafication);
    }
    return user;
  }

  async deactivate(id: string): Promise<any> {
    const user = await this.userModel.findById(id);
    if (user) {
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        status: 'inactive',
      });

      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  private normalizeEmail(email: string): string {
    return (email ?? '').trim().toLowerCase().replace(/\s+/g, ''); // removes spaces, tabs, newlines anywhere
  }

  async findUser(email: string): Promise<any | undefined> {
    const normalizedEmail = this.normalizeEmail(email);

    const OldUser = await this.userModel
      .find({
        'profileData.userAbout.email': normalizedEmail,
      })
      .populate([
        { path: 'client', model: 'Company' },
        { path: 'structure', model: 'Company' },
        {
          path: 'linkedUsers',
          model: 'User',
          select: ['profileData.header', 'profileData.userAbout'],
        },
        { path: 'qualificatorId', model: 'User' },
      ]);

    if (!OldUser[0]) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    }
    return OldUser[0];
  }
  async findUsersProfile(): Promise<any | undefined> {
    const OldUser: any = await this.userModel
      .find({
        'profileData.role': 'member',
      })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);

    if (!OldUser) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      const cvtech = await this.CvtechModule.find().populate([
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
      ]);
      //console.log('eeeeeeeeeeeeee', cvtech)
      const UserData = OldUser.map((el: any) => {
        return {
          user: el?._doc,
          cvdata: cvtech?.filter((elm: any) =>
            (el?._doc?._id).equals(elm?.userId?._id),
          ),
        };
      });
      return UserData;
    }
  }

  async findUserByCriteria(filter: any): Promise<any | undefined> {
    const users = await this.userModel
      .find({
        $or: [
          { 'profileData.role': 'member' },
          { 'profileData.role': 'guest' },
          { 'profileData.role': 'candidatAdmin' },
          { 'profileData.role': 'candidatMember' },
        ],

        'profileData.header.designation': {
          $regex: `.*${filter?.designation ?? ''}.*`,
          $options: 'i',
        },
        'profileData.header.username': {
          $regex: `.*${filter?.username ?? ''}.*`,
          $options: 'i',
        },
        'profileData.userAbout.lives': {
          $regex: `.*${filter?.address ?? ''}.*`,
          $options: 'i',
        },
      })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);

    if (!users) {
      throw new HttpException('Users Not Found ', HttpStatus.NOT_FOUND);
    } else {
      let filteredUsers = users;
      if (!isEmpty(filter?.skills)) {
        filteredUsers = filteredUsers.filter((user) =>
          !isEmpty(user?.skills)
            ? !isEmpty(
                user?.skills.find((el) =>
                  filter?.skills.includes(el.toLowerCase()),
                ),
              )
            : false,
        );
      }

      if (!isEmpty(filter?.member) || !isNil(filter?.member)) {
        if (filter?.member === true) {
          filteredUsers = filteredUsers.filter(
            (user) => user.profileData.role === 'member',
          );
        } else {
          filteredUsers = filteredUsers.filter(
            (user) => user.profileData.role !== 'member',
          );
        }
      }

      return filteredUsers;
    }
  }

  async findUserRole(role: string): Promise<any | undefined> {
    const OldUser = await this.userModel.find({
      'profileData.role': role,
    });

    if (!OldUser) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return OldUser;
    }
  }

  async findUserByHashedPass(params: {
    password: string;
    email: string;
  }): Promise<any | undefined> {
    const OldUser = await this.userModel
      .find({
        'profileData.userAbout.email': params.email,
        password: params.password,
      })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);

    if (!OldUser[0]) {
      throw new HttpException('not Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return OldUser[0];
    }
  }

  async loginAsUser(body: any) {
    const user = await this.findUserByHashedPass(body);
    if (user) {
      const payload = {
        email: user.profileData.userAbout.email,
        sub: user._id,
        role: user.profileData.role,
      };
      const access_token = this.jwtService.sign(payload, {
        secret: process.env.JWT_SECRET,
      });

      const role = encryptString(
        user.profileData.role,
        access_token.slice(0, 16),
      );

      const ability = encryptString(
        abilityToString(user.ability),
        access_token.slice(0, 16),
      );

      const userData = {
        ...user,
        role: role,
        ability: ability,
        landingurl: user.profileData.landingurl,
      };

      return {
        access_token: access_token,
        user_data: {
          ...userData,
          restricted: user.profileData.restricted,
          endOffer: user.profileData.endOffer,
          avatar: user.profileData.header.avatar,
          email: user.profileData.userAbout.email,
          username: user.profileData.header.username,
          landingurl: user.profileData.landingurl,
        },
      };
    } else {
      throw new NotFoundException('user does not exist!');
    }
  }
  async findadminUser(): Promise<any | undefined> {
    const OldUser = await this.userModel.find({
      $or: [
        { 'profileData.role': 'admin' },
        { 'profileData.role': 'superadmin' },
      ],
    });

    if (!OldUser) {
      throw new HttpException('Email Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return OldUser;
    }
  }

  async findUserByRole(): Promise<any | undefined> {
    const user = await this.userModel.aggregate([
      {
        $group: {
          _id: '$profileData.role',
          users: { $push: '$$ROOT' },
          totalUsers: { $sum: 1 },
        },
      },
    ]);

    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return user;
    }
  }

  async findUsers(): Promise<any | undefined> {
    const user = await this.userModel
      .find()
      .select('-ability')
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return user;
    }
  }
  async findUsersByFilters(filter: any): Promise<any> {
    const query: any = {
      'profileData.role': { $ne: 'superadmin' },
    };

    // Search by name or email
    if (filter?.search && filter.search.trim()) {
      const s = filter.search.trim();
      query.$or = [
        { 'profileData.header.username': { $regex: s, $options: 'i' } },
        { 'profileData.userAbout.email': { $regex: s, $options: 'i' } },
      ];
    }

    // Search by designation
    if (filter?.designation && filter.designation.trim()) {
      query['profileData.header.designation'] = {
        $regex: filter.designation.trim(),
        $options: 'i',
      };
    }

    // Filter by role labels
    if (filter?.role && filter.role.length > 0) {
      query['profileData.roleLabel'] = { $in: filter.role };
    }

    // Filter by jobStatus
    if (filter?.jobStatus && filter.jobStatus.length > 0) {
      query['jobStatus'] = { $in: filter.jobStatus };
    }

    // Filter by jobType
    if (filter?.jobType && filter.jobType.length > 0) {
      query['jobType'] = { $in: filter.jobType };
    }

    // Filter by client
    if (filter?.client && filter.client.length > 0) {
      const validClients = (Array.isArray(filter.client) ? filter.client : [filter.client]).filter((c: string) => c && c.trim());
      if (validClients.length > 0) {
        query['client'] = { $in: validClients };
      }
    }

    // Filter by finalClient
    if (filter?.finalClient && filter.finalClient.length > 0) {
      query['finalClient'] = {
        $in: filter.finalClient.map((f: string) => new RegExp(`^${f}$`, 'i')),
      };
    }

    // Filter by status (active, inactive, exit)
    if (filter?.status && filter.status.length > 0) {
      const statusFilters = filter.status as string[];
      if (statusFilters.includes('exit')) {
        query['dateOfEnd'] = { $ne: null, $lte: new Date().toISOString() };
      } else if (statusFilters.includes('active')) {
        query['status'] = 'active';
        query.$and = query.$and || [];
        query.$and.push({
          $or: [
            { dateOfEnd: null },
            { dateOfEnd: '' },
            { dateOfEnd: { $gte: new Date().toISOString() } },
          ],
        });
      } else {
        query['status'] = { $in: statusFilters };
      }
    }

    // Filter by movement type and/or month
    if (filter?.movementType || filter?.movementMonth) {
      const movementType = filter?.movementType || 'all';
      const hasMonth = !!filter?.movementMonth;
      const now = new Date().toISOString();

      if (hasMonth) {
        query.$and = query.$and || [];
        const startOfMonth = moment(filter.movementMonth).startOf('month').toISOString();
        const endOfMonth = moment(filter.movementMonth).endOf('month').toISOString();

        if (movementType === 'entries') {
          query.$and.push({
            dateOfStart: { $gte: startOfMonth, $lte: endOfMonth },
          });
        } else if (movementType === 'exits') {
          query.$and.push({
            dateOfEnd: { $ne: null, $gte: startOfMonth, $lte: endOfMonth },
          });
        } else {
          query.$and.push({
            $or: [
              { dateOfStart: { $gte: startOfMonth, $lte: endOfMonth } },
              { dateOfEnd: { $ne: null, $gte: startOfMonth, $lte: endOfMonth } },
            ],
          });
        }
      } else {
        // Sans mois
        if (movementType === 'entries') {
          // Encore en poste = pas de dateOfEnd ou dateOfEnd dans le futur
          query.$and = query.$and || [];
          query.$and.push({
            $or: [
              { dateOfEnd: null },
              { dateOfEnd: '' },
              { dateOfEnd: { $gt: now } },
            ],
          });
        } else if (movementType === 'exits') {
          // Tous les sortis = dateOfEnd passée
          query.$and = query.$and || [];
          query.$and.push({
            dateOfEnd: { $ne: null, $nin: [''], $lte: now },
          });
        }
        // 'all' sans mois = pas de filtre, on ne touche pas à query
      }
    }

    // Get all matching users for stats calculation
    const allMatching = await this.userModel
      .find(query)
      .populate([
        { path: 'client', model: 'Company' },
        { path: 'structure', model: 'Company' },
      ])
      .lean();

    // Compute stats from all matching data
    const now = new Date();
    const nowM = moment();
    const induty = allMatching.filter(
      (el: any) =>
        !(el?.dateOfEnd && !_.isEmpty(el.dateOfEnd) && moment(el.dateOfEnd).isBefore(nowM)),
    );

    const stats = {
      totalUser: allMatching.length,
      activeUser: allMatching.filter(
        (el: any) =>
          el.status === 'active' &&
          !(el?.dateOfEnd && !_.isEmpty(el.dateOfEnd) && moment(el.dateOfEnd).isBefore(nowM)),
      ).length,
      disabledUser: allMatching.filter(
        (el: any) => el?.dateOfEnd && !_.isEmpty(el.dateOfEnd) && moment(el.dateOfEnd).isBefore(nowM),
      ).length,
      outthismonth: allMatching.filter(
        (el: any) => el?.dateOfEnd && !_.isEmpty(el.dateOfEnd) && nowM.isSame(moment(el.dateOfEnd), 'month'),
      ).length,
      inthismonth: allMatching.filter(
        (el: any) => el?.dateOfStart && !_.isEmpty(el.dateOfStart) && nowM.isSame(moment(el.dateOfStart), 'month'),
      ).length,
      portageUser: induty.filter((el: any) => el.jobStatus === 'portage').length,
      cdiUser: induty.filter((el: any) => el.jobStatus === 'CDI').length,
      freelanceUser: induty.filter((el: any) => el.jobStatus === 'freelance').length,
      candiateUser: induty.filter((el: any) =>
        _.lowerCase(el?.profileData?.role).includes('candidat'),
      ).length,
    };

    // Onboarding filter
    const STEPS_BY_ROLE = {
      member: ['craConfig', 'cooptEngineConfig', 'VariableDePaixConfig', 'BonCommande'],
      candidatMember: ['craConfig', 'cooptEngineConfig'],
      admin: ['craConfig', 'VariableDePaixConfig'],
      superadmin: ['craConfig', 'VariableDePaixConfig'],
      guest: ['cooptEngineConfig'],
      companyAdmin: [],
      candidatAdmin: [],
      companyPartner: [],
      companyMember: [],
      companyCandidat: [],
    };

    let finalData = allMatching;

    // Apply onboarding filter
    if (!_.isEmpty(filter?.onboarding)) {
      // Load valid BDCs for onboarding check
      const bcModel = this.userModel.db.model('BC');
      const nonArchivedBCs = await bcModel
        .find({ status: { $ne: 'Archived' } })
        .select('consultant enddate')
        .lean();

      const validBCs = nonArchivedBCs.filter((bc: any) => {
        if (!bc.enddate || bc.enddate === 'NA' || _.isEmpty(bc.enddate)) return true;
        const endM = moment(bc.enddate, ['DD-MM-YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY']);
        if (!endM.isValid()) return true;
        return endM.diff(moment(), 'days') > 0;
      });

      const usersWithBc = new Set(
        validBCs.map((bc: any) => bc.consultant?.toString()),
      );

      finalData = finalData.filter((user: any) => {
        const role = user?.profileData?.role ?? 'member';
        const stepIds = STEPS_BY_ROLE[role] ?? STEPS_BY_ROLE['member'];
        if (stepIds.length === 0) {
          return filter.onboarding.includes('not_applicable');
        }
        const hasBc = usersWithBc.has(user._id?.toString());
        const effectiveCompleted = (user?.onboardingSteps || []).filter(
          (s: string) => stepIds.includes(s) && (s !== 'BonCommande' || hasBc),
        ).length;
        const pct = Math.round((effectiveCompleted / stepIds.length) * 100);
        if (pct === 0) return filter.onboarding.includes('not_started');
        if (pct >= 100) return filter.onboarding.includes('completed');
        return filter.onboarding.includes('in_progress');
      });
    }

    const total = finalData.length;

    // Paginate
    const page = filter?.page ?? 1;
    const perPage = filter?.perPage ?? 10;
    const start = (page - 1) * perPage;
    const data = finalData.slice(start, start + perPage);

    return { data, total, stats, page, perPage };
  }

  async findUsersMembers(): Promise<any | undefined> {
    const user = await this.userModel
      .find({ 'profileData.role': 'member' })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return user;
    }
  }
  async findUsersMembersFreelance(): Promise<any | undefined> {
    const user = await this.userModel
      .find({ 'profileData.role': 'member', jobStatus: 'freelance' })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return user;
    }
  }

  async findUsersByType(type: string): Promise<any | undefined> {
    const user = await this.userModel
      .find({
        jobStatus: type,
        'profileData.role': 'member',
      })
      .populate([
        {
          path: 'client',
          model: 'Company',
        },
        {
          path: 'qualificatorId',
          model: 'User',
        },
        {
          path: 'structure',
          model: 'Company',
        },
      ]);

    return user;
  }

  async findUsersLeadBord(onlyTopThree: boolean): Promise<any | undefined> {
    const user = await this.userModel.find().select('-ability');
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      // const list = [];

      // const arrayOfPromiseToNafication = [];
      // user.forEach((u: any) => {
      //   arrayOfPromiseToNafication.push(this.calculateScoreCoopt(u._id));
      // });
      // const res1 = await Promise.all(arrayOfPromiseToNafication);

      // user.forEach(async (u, i) => {
      //   const linkedScore = res1.find((el) =>
      //     new Types.ObjectId(el?.userId).equals(u._id),
      //   );
      //   list.push({ user: u, score: linkedScore });
      // });

      // const SortedUser = _.reverse(
      //   _.sortBy(list, (obj) => Number(obj.score.score)),
      // );
      const SortedUser = _.reverse(_.sortBy(user, (obj) => Number(obj.score)));

      // const SortedUserFiltered = SortedUser.filter(
      //   (el) => el.user.profileData.role === 'member',
      // );
      const SortedUserFiltered = SortedUser.filter(
        (el) => el.profileData.role === 'member',
      ).map((el: any) => ({
        user: { ...el?._doc },
        score: { details: el?.details, score: el?.score, userId: el?._id },
      }));

      if (onlyTopThree) {
        if (SortedUserFiltered.length >= 3) {
          return SortedUserFiltered.slice(0, 3);
        } else {
          return SortedUserFiltered;
        }
      } else {
        return SortedUserFiltered;
      }
    }
  }

  async findUserById(id: string): Promise<any | undefined> {
    const user = await this.userModel.findById(id).populate([
      {
        path: 'linkedUsers',
        model: 'User',
        select: ['profileData.header', 'profileData.userAbout'],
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
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      // const score = await this.calculateScoreCoopt(user._id);
      return { user, score: user.score, details: user.details };
    }
  }
  async getUserById(id: string): Promise<any | undefined> {
    const user = await this.userModel.findById(id).populate([
      {
        path: 'linkedUsers',
        model: 'User',
        select: ['profileData.header', 'profileData.userAbout'],
      },
      {
        path: 'client',
        model: 'Company', //addstructure in all
      },
      {
        path: 'structure',
        model: 'Company',
      },
    ]);
    if (!user) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return user;
    }
  }
  async updateIsOnline(userId: string, val: boolean): Promise<any | undefined> {
    let user;
    if (val) {
      user = await this.userModel.updateOne(
        { _id: userId },
        {
          $set: {
            isOnline: val,
            isOnlineTime: moment().format('YYYY-MM-DD HH:mm:ss'),
          },
        },
      );
    } else {
      user = await this.userModel.updateOne(
        { _id: userId },
        {
          $set: {
            isOnline: val,
          },
        },
      );
    }
    if (user) {
      return user;
    } else {
      throw new HttpException('user not found', HttpStatus.NOT_FOUND);
    }
  }

  async updateisQualificator(userId: string): Promise<any | undefined> {
    const user = await this.userModel.findById(userId);
    if (user) {
      let abilities = user.ability;

      if (!user.isQualificator) {
        abilities.push({
          action: 'Read',
          subject: 'userQualifications',
        });
      } else {
        abilities = abilities.filter(
          (el) => el.subject !== 'userQualifications',
        );
      }

      await this.userModel.updateOne(
        { _id: userId },
        {
          $set: {
            isQualificator: !user.isQualificator,
            ability: abilities,
          },
        },
      );
      return user;
    } else {
      throw new HttpException('user not found', HttpStatus.NOT_FOUND);
    }
  }

  async deleteuser(id: string): Promise<User | undefined> {
    const user = await this.userModel.findOneAndDelete({ _id: id });
    if (!user) {
      throw new HttpException('User Not Found ', HttpStatus.NOT_FOUND);
    } else {
      const curMonth = moment().format('YYYY-MM');
      const prevMonth = moment().subtract(1, 'month').format('YYYY-MM');
      this.eventEmitter.emit('dashboard.refresh', { month: curMonth });
      this.eventEmitter.emit('dashboard.refresh', { month: prevMonth });
      return user;
    }
  }

  async ResetUserPassword(restpassDto: ResetUserPasswordDto): Promise<any> {
    const user = await this.userModel.find({
      'profileData.userAbout.email': restpassDto.email,
    });

    if (user[0]) {
      const isPasswordMatch = await bcrypt.compare(
        restpassDto.oldPassword,
        user[0].password,
      );

      if (isPasswordMatch) {
        const newpassword = await bcrypt.hash(restpassDto.newPassword, 10);

        await this.userModel.findByIdAndUpdate(user[0]._id, {
          password: newpassword,
        });

        return { message: 'Password updated with success' };
      } else {
        throw new HttpException('Password not match', HttpStatus.BAD_REQUEST);
      }
    } else {
      throw new HttpException('User not FOUND', HttpStatus.NOT_FOUND);
    }
  }

  async UpdateUserSkills(id: string, skills: string[]): Promise<any> {
    //
    const user = await this.userModel.findById(id);
    if (user) {
      const newUser = await this.userModel.findByIdAndUpdate(user._id, {
        skills: skills || user.skills,
        useHrFlow: user.useHrFlowQuota !== 0,
        useHrFlowQuota: user.useHrFlowQuota - 1,
      });

      return newUser;
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async UpdateUsersUseHrFlowQuota(): Promise<any> {
    await this.userModel.updateMany({
      useHrFlow: true,
      useHrFlowQuota: 3,
    });
  }

  async ResetAdminUserPassword(
    restpassDto: ResetUserAdminPasswordDto,
  ): Promise<any> {
    const user = await this.userModel.findById(restpassDto.id);

    if (user) {
      const newpassword = await bcrypt.hash(restpassDto.Password, 10);
      await this.userModel.findByIdAndUpdate(restpassDto.id, {
        password: newpassword,
      });
      return user;
    } else {
      throw new HttpException('User not FOUND *', HttpStatus.NOT_FOUND);
    }
  }

  async ResetMyPassword(id: string, password: any): Promise<any> {
    const user = await this.userModel.findById(id);

    if (user) {
      const newpassword = await bcrypt.hash(password.password, 10);

      await this.userModel.findByIdAndUpdate(user._id, {
        password: newpassword,
        changePass: true,
      });

      return { message: 'Password updated with success' };
    } else {
      throw new HttpException('User not FOUND', HttpStatus.NOT_FOUND);
    }
  }

  async findlegalDocByUserId(user: string): Promise<any | undefined> {
    const listDocType = await this.parListService.findParListByParcode(
      'DOCTYPE',
    );

    const LegalDocFelterd = await this.legalDocModule
      .find({ user: user })
      .populate([
        {
          path: 'user',
        },
      ]);
    const legalDocs = [];

    if (!_.isEmpty(LegalDocFelterd)) {
      listDocType.forEach((el) => {
        const legalDocFelterdtype = LegalDocFelterd.filter(
          (elm) => elm?.documentType === el?.parvalue,
        )[0];

        legalDocs.push({
          _id: legalDocFelterdtype?._id,
          date: legalDocFelterdtype?.date,
          file: legalDocFelterdtype?.file,
          documentType: el?.parvalue,
          status: legalDocFelterdtype?.status ?? 'not Found',
          statusDue:
            moment(legalDocFelterdtype?.date, 'DD-MM-YYYY').isValid() &&
            moment().isSameOrAfter(
              moment(legalDocFelterdtype?.date, 'DD-MM-YYYY'),
            )
              ? 'expired'
              : 'Nexpired',
        });
      });
    }

    return {
      user: user,
      doc: _.isEmpty(LegalDocFelterd)
        ? listDocType.map((el: any) => ({
            _id: undefined,
            date: null,
            file: 'NA',
            documentType: el?.parvalue,
            status: 'not Found',
            statusDue: 'NA',
          }))
        : legalDocs,
    };
  }

  async ProfileProgress(id: string): Promise<any> {
    const user = await this.userModel.findById(id);

    if (user) {
      const avatar = user.profileData.header.avatar;
      const cover = user.profileData.header.coverImg;
      const designation = user.profileData.header.designation;
      const address = user.profileData.userAbout.lives;
      const availability = user.availability;
      const skills = user.skills ?? null;

      const cvFile = user.profileData.cvfile;
      const cvtech =
        (await this.CvtechModule.findOne({ userId: user._id })) ?? null;

      const company =
        (await this.CompanyModel.findOne({
          userId: user._id,
        })) ?? null;
      const Docs = (await this.findlegalDocByUserId(user._id)) ?? null;

      return {
        avatar,
        cover,
        designation,
        address,
        skills,
        availability,
        cvFile,
        cvtech,
        company,
        mobilites: user.mobilites,
        secteurs: user.secteurs,
        postes: user.postes,
        mainSkills: user.mainSkills,
        Docs,
      };
    } else {
      throw new HttpException('User Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async calculateScoreCoopt(id: string): Promise<any> {
    const nbcoop = await this.CooptationModule.find({ member: id }).populate([
      {
        path: 'offer',
        populate: [
          {
            path: 'create_by',
            model: 'User',
            select: ['profileData.header', 'profileData.role'],
          },
        ],
      },
      {
        path: 'cvtech',
      },
    ]);

    nbcoop.filter(
      (el) =>
        moment(el?.date, 'MMMM Do, YYYY, h:mma').month() === moment().month(),
    );

    const coopsucc = await this.CooptationModule.find({
      member: id,
      $or: [{ status: 'accepted' }],
    }).populate({
      path: 'candidat',
      select: ['profileData.role'],
    });

    coopsucc.filter(
      (el) =>
        moment(el?.date, 'MMMM Do, YYYY, h:mma').month() === moment().month(),
    );

    let EffiScore = 0;
    let ActiviteScore = 0;
    let ReactiviteScore = 0;
    let QualiteScore = 0;

    if (nbcoop.length === 0) {
      ActiviteScore = 0;
    } else if (nbcoop.length < 10 || nbcoop.length > 1) {
      ActiviteScore = 25;
    } else if (nbcoop.length < 20 || nbcoop.length > 10) {
      ActiviteScore = 50;
    } else if (nbcoop.length < 50 || nbcoop.length > 20) {
      ActiviteScore = 75;
    } else {
      ActiviteScore = 100;
    }

    if (coopsucc.length != 0) {
      EffiScore = (coopsucc.length / nbcoop.length) * 100;
    }

    let avgSkills = 0;
    let nb = 0;
    nbcoop.forEach((el) => {
      if (el.submitedSkills.length > 0) {
        const skills =
          (_.sumBy(el.submitedSkills, 'rate') /
            (el.submitedSkills.length * 5)) *
          100;
        avgSkills = avgSkills + skills;
        nb++;
      }
    });

    if (avgSkills > 0 && nb > 0) {
      QualiteScore = avgSkills / nb;
    }

    let avgQA = 0;
    let nbQA = 0;

    if (nbcoop.length > 0) {
      nbcoop.forEach((el) => {
        if (el?.offer?.date) {
          const duration = moment
            .duration(
              moment(el?.offer?.date, 'MMMM Do, YYYY, h:mma').diff(
                moment(el?.date, 'MMMM Do, YYYY, h:mma'),
              ),
            )
            .asHours();

          if (duration <= 1) {
            avgQA = avgQA + 100;
          } else if (duration >= 1 || duration <= 24) {
            avgQA = avgQA + 75;
          } else if (duration >= 4 || duration <= 24) {
            avgQA = avgQA + 50;
          } else if (duration > 24) {
            avgQA = avgQA + 0;
          }

          nbQA++;
        }
      });
    }

    if (avgQA && nbQA) {
      ReactiviteScore = avgQA / nbQA;
    }

    let p1 = 0.4;
    let p2 = 0.2;
    let p3 = 0.2;
    let p4 = 0.2;
    const pondurations = await this.GlobalVarService.findglobalVarBymodule(
      'SCORING',
    );

    if (pondurations) {
      pondurations.variables.forEach((el) => {
        if (el.name === 'Efficacity') {
          p1 = Number(el.value);
        } else if (el.name === 'Activity') {
          p2 = Number(el.value);
        } else if (el.name === 'Reactivity') {
          p3 = Number(el.value);
        } else if (el.name === 'Quality') {
          p4 = Number(el.value);
        }
      });
      const Score =
        Number(EffiScore.toFixed(2)) * p1 +
        Number(ActiviteScore.toFixed(2)) * p2 +
        Number(QualiteScore.toFixed(2)) * p3 +
        Number(ReactiviteScore.toFixed(2)) * p4;

      return {
        score: `${Score.toFixed(2)}`,
        userId: id,
        details: {
          Efficacity: Number(EffiScore.toFixed(2)),
          Activity: Number(ActiviteScore.toFixed(2)),
          Quality: Number(QualiteScore.toFixed(2)),
          Reactivity: Number(ReactiviteScore.toFixed(2)),
        },
      };
    }

    return {
      score: `${EffiScore.toFixed(2)}`,
      userId: id,
      details: {
        Efficacity: Number(EffiScore.toFixed(2)),
        Activity: Number(ActiviteScore.toFixed(2)),
        Quality: Number(QualiteScore.toFixed(2)),
        Reactivity: Number(ReactiviteScore.toFixed(2)),
      },
    };
  }

  async updateShowAdvantagesBulk(
    updates: { userId: string; showAdvantages: boolean }[],
  ): Promise<any> {
    if (!updates || updates.length === 0) {
      return;
    }

    const bulkOps = updates.map(({ userId, showAdvantages }) => ({
      updateOne: {
        filter: { _id: userId },
        update: {
          $set: {
            showAdvantages,
          },
        },
      },
    }));

    const result = await this.userModel.bulkWrite(bulkOps);

    if (result) {
      return result;
    } else {
      throw new HttpException('user not found', HttpStatus.NOT_FOUND);
    }
  }

  async getUsersByPermission(subject: string): Promise<Array<any>> {
    const users = await this.userModel
      .find({ 'ability.subject': subject })
      .select('_id profileData showAdvantages')
      .lean()
      .exec();

    return users || [];
  }

  async startCrone() {
    if (!shouldRunCronJobs()) return;
    const job = new CronJob(`00 00 * * *`, async () => {
      this.logger.verbose(
        `********************************* CronJob USER IS RUNING ${moment().format(
          'YYYY-MM-DD',
        )} ************************************`,
      );
      const users = await this.findUsers();
      const userIDs = users
        .filter(
          (el) =>
            !isNil(el.dateOfEnd) &&
            !isEmpty(el.dateOfEnd) &&
            moment(el.dateOfEnd, 'YYYY-MM-DD').isSameOrBefore(moment()),
        )
        .map((elm) => elm._id);

      if (!isEmpty(userIDs)) {
        await this.BCModule.updateMany(
          { consultant: { $in: userIDs } },
          { $set: { status: 'Archived' } },
        );

        this.logger.verbose(
          `UPDATING ALL BC TO Archived ==== > user ids : ${userIDs}`,
        );
      } else {
        this.logger.verbose(`USER IDs IS EMPTY ====== > NO ACTION TO DO`);
      }
    });

    this.schedulerRegistry.addCronJob('DailyUSER', job);
    job.start();
  }
  async startCroneIsOnline() {
    if (!shouldRunCronJobs()) return;
    this.logger.verbose(
      `RUNING CRONJOB startCroneIsOnline USER ==== > ${moment().format(
        'YYYY-MM-DD',
      )}`,
    );
    const job = new CronJob(`*/5 * * * *`, async () => {
      const onlineUsers = await this.userModel.find({ isOnline: true });
      const onlineUsersIds = onlineUsers
        .filter(
          (el) =>
            moment().diff(
              moment(el.isOnlineTime, 'YYYY-MM-DD HH:mm:ss'),
              'minute',
            ) > 5, //if > 5 min from last connection
        )
        .map((el) => String(el._id));

      await this.userModel.updateMany(
        { _id: { $in: onlineUsersIds } },
        { $set: { isOnline: false } },
      );
    });

    this.schedulerRegistry.addCronJob('isOnline', job);
    job.start();
  }
  async startCroneCalculateScore() {
    if (!shouldRunCronJobs()) return;
    this.logger.verbose(
      `RUNING CRONJOB startCroneCalculateScore USER ==== > ${moment().format(
        'YYYY-MM-DD',
      )}`,
    );
    const job = new CronJob(`0 0 * * *`, async () => {
      const user = await this.userModel.find().select('-ability');
      const arrayOfPromise = [];
      user.forEach((u: any) => {
        arrayOfPromise.push(this.calculateScoreCoopt(u._id));
      });
      const listScores = await Promise.all(arrayOfPromise);

      const arrayOfPromiseForUpdate = [];
      listScores.forEach((el) => {
        arrayOfPromiseForUpdate.push(
          this.userModel.updateOne(
            { _id: el?.userId },
            {
              details: el?.details,
              score: el?.score,
            },
          ),
        );
      });
      await Promise.all(arrayOfPromiseForUpdate);
    });

    this.schedulerRegistry.addCronJob('CalculateScore', job);
    job.start();
  }

  async startCroneResetUseFlow() {
    if (!shouldRunCronJobs()) return;
    this.logger.verbose(
      `RUNING CRONJOB startCroneResetUseFlow USER ==== > ${moment().format(
        'YYYY-MM-DD',
      )}`,
    );
    const job = new CronJob(`0 0 25 * *`, async () => {
      await this.UpdateUsersUseHrFlowQuota();
    });

    this.schedulerRegistry.addCronJob('UsersUseHrFlowQuotaReset', job);
    job.start();
  }
}
