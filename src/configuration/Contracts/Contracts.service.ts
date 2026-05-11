import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isEmpty, isNaN, isNil } from 'lodash';
import { Model } from 'mongoose';
import { ContractsSchemaDocument } from 'src/configuration/Contracts/Contracts.schema';
import { Contracts } from 'src/configuration/Contracts/dtos/Contracts.DTO';
import * as pdf from 'pdf-parse';
import * as fs from 'fs';
import * as _ from 'lodash';

@Injectable()
export class ContractsService {
  constructor(
    @InjectModel('Contracts')
    private readonly ContractsModule: Model<ContractsSchemaDocument>,
  ) {}

  async saveContracts(ContractsDTO: Contracts): Promise<any> {
    try {
      const newContracts = await this.ContractsModule.create(ContractsDTO);
      return newContracts.save();
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateContracts(id: string, ContractsDTO: Contracts): Promise<any> {
    const Contracts = await this.ContractsModule.findById(id);
    try {
      const newContracts = await this.ContractsModule.findByIdAndUpdate(id, {
        company: ContractsDTO?.company ?? Contracts?.company,
        numContract: ContractsDTO?.numContract ?? Contracts?.numContract,
        address: ContractsDTO?.address ?? Contracts?.address,
        SIREN: ContractsDTO?.SIREN ?? Contracts?.SIREN,
        gerant: ContractsDTO?.gerant ?? Contracts?.gerant,
        poste: ContractsDTO?.poste ?? Contracts?.poste,
        datePayFact: ContractsDTO?.datePayFact ?? Contracts?.datePayFact,
        date: ContractsDTO?.date ?? Contracts?.date,
        modalitePrestation:
          ContractsDTO?.modalitePrestation ?? Contracts?.modalitePrestation,
        coorespondClient:
          ContractsDTO?.coorespondClient ?? Contracts?.coorespondClient,
        coorespondPrestataire:
          ContractsDTO?.coorespondPrestataire ??
          Contracts?.coorespondPrestataire,
        intervPrestataire:
          ContractsDTO?.intervPrestataire ?? Contracts?.intervPrestataire,
        lieuExecPrestation:
          ContractsDTO?.lieuExecPrestation ?? Contracts?.lieuExecPrestation,
        missionStartDate:
          ContractsDTO?.missionStartDate ?? Contracts?.missionStartDate,
        missionEndDate:
          ContractsDTO?.missionEndDate ?? Contracts?.missionEndDate,
        TJM: ContractsDTO?.TJM ?? Contracts?.TJM,
        delaiModalReglement:
          ContractsDTO?.delaiModalReglement ?? Contracts?.delaiModalReglement,
        nameCandidat: ContractsDTO?.nameCandidat ?? Contracts?.nameCandidat,
        candidatAdress:
          ContractsDTO?.candidatAdress ?? Contracts?.candidatAdress,
        candidatSecuriteSocial:
          ContractsDTO?.candidatSecuriteSocial ??
          Contracts?.candidatSecuriteSocial,
        candidatNationalite:
          ContractsDTO?.candidatNationalite ?? Contracts?.candidatNationalite,
        candidatBirthAdress:
          ContractsDTO?.candidatBirthAdress ?? Contracts?.candidatBirthAdress,
        candidatNumCarteSejour:
          ContractsDTO?.candidatNumCarteSejour ??
          Contracts?.candidatNumCarteSejour,
        candidatCarteSejourEndDate:
          ContractsDTO?.candidatCarteSejourEndDate ??
          Contracts?.candidatCarteSejourEndDate,
        salaryLevelEngagement:
          ContractsDTO?.salaryLevelEngagement ??
          Contracts?.salaryLevelEngagement,
        periodeEssai: ContractsDTO?.periodeEssai ?? Contracts?.periodeEssai,
        annualBrute: ContractsDTO?.annualBrute ?? Contracts?.annualBrute,
        fraisGestion: ContractsDTO?.fraisGestion ?? Contracts?.fraisGestion,
        model: ContractsDTO?.model ?? Contracts?.model,
        file: ContractsDTO?.file ?? Contracts?.file,
        gender: ContractsDTO?.gender ?? Contracts?.gender,
        identity: ContractsDTO?.identity ?? Contracts?.identity,

        statusJuridique:
          ContractsDTO?.statusJuridique ?? Contracts?.statusJuridique,
        companyRCS: ContractsDTO?.companyRCS ?? Contracts?.companyRCS,
        presentedBy: ContractsDTO?.presentedBy ?? Contracts?.presentedBy,
        region: ContractsDTO?.region ?? Contracts?.region,
        nameOfPresentedBy:
          ContractsDTO?.nameOfPresentedBy ?? Contracts?.nameOfPresentedBy,
        posteOfPresentedBy:
          ContractsDTO?.posteOfPresentedBy ?? Contracts?.posteOfPresentedBy,
        prospectCompany:
          ContractsDTO?.prospectCompany ?? Contracts?.prospectCompany,
        targetCompany: ContractsDTO?.targetCompany ?? Contracts?.targetCompany,
        consultant: ContractsDTO?.consultant ?? Contracts?.consultant,
        versementAmount:
          ContractsDTO?.versementAmount ?? Contracts?.versementAmount,
        commisionPayDate:
          ContractsDTO?.commisionPayDate ?? Contracts?.commisionPayDate,
        conditionStartDate:
          ContractsDTO?.conditionStartDate ?? Contracts?.conditionStartDate,
      });
      return newContracts;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findAllContracts(): Promise<Contracts[] | undefined> {
    const Contracts = await this.ContractsModule.find();
    if (!Contracts) {
      throw new HttpException('No Contracts is Found ', HttpStatus.NOT_FOUND);
    } else {
      return Contracts;
    }
  }

  async deleteContracts(id: string): Promise<Contracts | undefined> {
    const Contracts = await this.ContractsModule.findOneAndDelete({
      _id: id,
    });
    if (!Contracts) {
      throw new HttpException('Contracts Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return Contracts;
    }
  }
}
