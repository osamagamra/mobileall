import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Company, CompanyDocument } from './company.Schema';
import { CreateCompanyDTO } from './dtos/company-dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { UserDocument } from 'src/user/user.schema';
import { NavBookService } from 'src/navbookmarks/navbookmarks.service';
import * as bcrypt from 'bcrypt';
import { parRolesService } from 'src/parRoles/parRoles.service';
import { isEmpty } from 'lodash';
@Injectable()
export class CompanyService {
  constructor(
    @InjectModel('Company')
    private readonly CompanyModel: Model<CompanyDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    private readonly NavBookService: NavBookService,
    private readonly parRolesService: parRolesService,
  ) {}

  async addCompany(CreateCompanyDTO: CreateCompanyDTO): Promise<any> {
    try {
      const OldCompany = await this.CompanyModel.findOne({
        name: CreateCompanyDTO.name,
        branding: CreateCompanyDTO.branding,
        field: CreateCompanyDTO.field,
        nbemployees: CreateCompanyDTO.nbemployees,
        about: CreateCompanyDTO.about,
        logo: CreateCompanyDTO.logo,
        signOrTamp: CreateCompanyDTO.signOrTamp,
        OfferType: CreateCompanyDTO.OfferType,
        caseTicketTJMPercentage: CreateCompanyDTO?.caseTicketTJMPercentage,
        caseHNO: CreateCompanyDTO?.caseHNO,
        caseAstreintes: CreateCompanyDTO?.caseAstreintes,
        caseOption: CreateCompanyDTO?.caseOption,
        typeHNO: CreateCompanyDTO.typeHNO,
        typeAstreintes: CreateCompanyDTO.typeAstreintes,
        sendInvType: CreateCompanyDTO?.sendInvType,
        responsableFActuration: CreateCompanyDTO?.responsableFActuration,
        pays: CreateCompanyDTO?.pays,
        ville: CreateCompanyDTO?.ville,
        code_postal: CreateCompanyDTO?.code_postal,
        address: CreateCompanyDTO?.address,
        SIRET: CreateCompanyDTO?.SIRET,
        contactADV: CreateCompanyDTO?.contactADV,
        coefTJM: CreateCompanyDTO?.coefTJM,
        userId: CreateCompanyDTO?.userId,
        typeDHHNO: CreateCompanyDTO.typeDHHNO,
        typeDHAstreintes: CreateCompanyDTO.typeDHAstreintes,
        consultantName: CreateCompanyDTO.consultantName,
      });

      if (!OldCompany) {
        const newUser = await this.CompanyModel.create(CreateCompanyDTO);
        newUser.save();

        if (!isEmpty(CreateCompanyDTO?.userId)) {
          const arrayOfPromiseToNafication = [];
          CreateCompanyDTO?.userId?.forEach((el: any) => {
            arrayOfPromiseToNafication.push(
              this.userModel.findByIdAndUpdate(new Types.ObjectId(el), {
                structure: newUser._id,
              }),
            );
          });
          await Promise.all(arrayOfPromiseToNafication);
        }

        const email = CreateCompanyDTO.email;

        const OldUser = await this.userModel.find({
          'profileData.userAbout.email': email,
        });

        if (!OldUser[0] && !isEmpty(email)) {
          let role = null;
          if (CreateCompanyDTO.companyType === 'internal') {
            role = await this.parRolesService.findRole('companyAdmin');
          } else {
            role = await this.parRolesService.findRoleNameAndRole(
              'companyAdmin',
              'companySupplier',
            );
          }

          const ability = [];
          role?.ability.map((e: any) => {
            ability.push({
              _id: e._id,
              action: e.action,
              subject: e.subject,
              status: e.status,
            });
          });

          const user = {
            profileData: {
              header: {
                avatar: CreateCompanyDTO.logo,
                username: CreateCompanyDTO.name,
                designation: 'Admin of Company :' + CreateCompanyDTO.name,
                coverImg: '',
                contact: CreateCompanyDTO.contactADV,
              },
              userAbout: {
                about: CreateCompanyDTO.about,
                joined: 'NON',
                lives: CreateCompanyDTO.location,
                website: CreateCompanyDTO.website ?? '',
                email: CreateCompanyDTO.email,
              },
              cvfile: '',
              landingurl: '/',
              role: 'companyAdmin',
              roleLabel:
                CreateCompanyDTO.companyType === 'internal'
                  ? 'companyAdmin'
                  : 'companySupplier',
              TJM: 0,
            },
            password: CreateCompanyDTO.password,
            linkedUsers: [],
            client: null,
            type: 'external',
            ability: ability,
            company: newUser?._id,
          };
          const User = await this.userModel.create(user);
          User.password = await bcrypt.hash(CreateCompanyDTO.password, 10);
          User.save();

          await this.NavBookService.addFavorite({
            userId: User._id,
            NavObj: [],
          });
          return newUser;
        } else {
          return newUser;
        }
      } else {
        throw new HttpException(
          'Company already exist',
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateCompany(
    id: string,
    CreateCompanyDTO: CreateCompanyDTO,
  ): Promise<any> {
    const Company = await this.CompanyModel.findById(id);

    if (Company) {
      try {
        const newCompany = await this.CompanyModel.findByIdAndUpdate(
          Company._id,
          {
            name: CreateCompanyDTO.name,
            branding: CreateCompanyDTO.branding || Company.branding,
            field: CreateCompanyDTO.field || Company.field,
            nbemployees: CreateCompanyDTO.nbemployees || Company.nbemployees,
            about: CreateCompanyDTO.about || Company.about,
            logo: CreateCompanyDTO.logo || Company.logo,
            signOrTamp: CreateCompanyDTO.signOrTamp || Company.signOrTamp,
            emailList: CreateCompanyDTO.emailList || Company.emailList,
            rcs: CreateCompanyDTO.rcs || Company.rcs,
            numTVA: CreateCompanyDTO.numTVA || Company.numTVA,
            numSIREN: CreateCompanyDTO.numSIREN || Company.numSIREN,
            tva: CreateCompanyDTO.tva || Company.tva,
            condPay: CreateCompanyDTO.condPay || Company.condPay,
            location: CreateCompanyDTO.location || Company.location,
            OfferType: CreateCompanyDTO.OfferType || Company.OfferType,
            caseTicketTJMPercentage:
              CreateCompanyDTO.caseTicketTJMPercentage ||
              Company.caseTicketTJMPercentage,
            caseHNO: CreateCompanyDTO.caseHNO || Company.caseHNO,
            caseAstreintes: CreateCompanyDTO?.caseAstreintes,
            caseOption: CreateCompanyDTO.caseOption || Company.caseOption,
            typeHNO: CreateCompanyDTO.typeHNO || Company.typeHNO,
            typeAstreintes:
              CreateCompanyDTO.typeAstreintes || Company.typeAstreintes,
            affacturage: CreateCompanyDTO.affacturage,
            companyType: CreateCompanyDTO.companyType,
            sendInvType: CreateCompanyDTO?.sendInvType,
            responsableFActuration: CreateCompanyDTO?.responsableFActuration,
            pays: CreateCompanyDTO?.pays,
            ville: CreateCompanyDTO?.ville,
            code_postal: CreateCompanyDTO?.code_postal,
            address: CreateCompanyDTO?.address,
            SIRET: CreateCompanyDTO?.SIRET,
            contactADV: CreateCompanyDTO?.contactADV,
            coefTJM: CreateCompanyDTO?.coefTJM,
            userId: CreateCompanyDTO?.userId,
            typeDHHNO: CreateCompanyDTO.typeDHHNO,
            typeDHAstreintes: CreateCompanyDTO.typeDHAstreintes,
            consultantName: CreateCompanyDTO.consultantName,
          },
        );

        if (!isEmpty(CreateCompanyDTO?.userId)) {
          const arrayOfPromiseToNafication = [];
          CreateCompanyDTO?.userId?.forEach((el: any) => {
            arrayOfPromiseToNafication.push(
              this.userModel.findByIdAndUpdate(new Types.ObjectId(el), {
                structure: newCompany._id,
              }),
            );
          });
          await Promise.all(arrayOfPromiseToNafication);
        }

        const updateTypeFact = await this.userModel.updateMany(
          { client: id },
          {
            factType: CreateCompanyDTO?.sendInvType,
          },
        );

        return newCompany;
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException('Company Not exist', HttpStatus.NOT_FOUND);
    }
  }
  async deleteCompany(id: string): Promise<Company | undefined> {
    const Company = await this.CompanyModel.findById(id);

    if (Company?.userId) {
      const arrayOfPromiseToNafication = [];
      Company?.userId?.forEach((el: any) => {
        arrayOfPromiseToNafication.push(
          this.userModel.findByIdAndUpdate(new Types.ObjectId(el), {
            structure: null,
          }),
        );
      });
      await Promise.all(arrayOfPromiseToNafication);
    }

    if (!Company) {
      throw new HttpException('Company Not Found ', HttpStatus.NOT_FOUND);
    } else {
      await this.CompanyModel.findByIdAndDelete(id);
      return Company;
    }
  }
  async findCompanys(): Promise<any | undefined> {
    const Company = await this.CompanyModel.find();
    if (!Company) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Company;
    }
  }
  async findMyCompanys(id: string): Promise<any | undefined> {
    const Company = await this.CompanyModel.find({
      userId: id,
      companyType: 'external',
    });
    if (!Company) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Company;
    }
  }

  async findCompanyByCriteria(filter: any): Promise<any | undefined> {
    const Company = await this.CompanyModel.find({
      name: {
        $regex: `.*${filter?.name ?? ''}.*`,
        $options: 'i',
      },
      companyType: {
        $regex: `.*${filter?.type ?? ''}.*`,
        $options: 'i',
      },
    }).populate([
      {
        path: 'userId',
        model: 'User',
        select: 'profileData',
      },
    ]);
    if (!Company) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      const page = filter?.page ?? 1;
      const perPage = filter?.perPage ?? 0;
      if (perPage > 0) {
        const total = Company.length;
        const start = (page - 1) * perPage;
        return { data: Company.slice(start, start + perPage), total, page, perPage };
      }
      return { data: Company, total: Company.length, page: 1, perPage: 0 };
    }
  }

  async findCompany(name: string): Promise<any | undefined> {
    const Company = await this.CompanyModel.findOne({ name: name });

    if (!Company) {
      throw new HttpException('Company Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Company;
    }
  }
  async findCompanyById(id: string): Promise<any | undefined> {
    const Company = await this.CompanyModel.findById({ _id: id });
    if (!Company) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return Company;
    }
  }
  async BackUp(data: any): Promise<any | undefined> {
    const deleteMany = await this.CompanyModel.deleteMany();
    const parList = await this.CompanyModel.insertMany(JSON.parse(data));
    return parList;
  }
}
