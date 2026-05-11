import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
  UseGuards,
  UseInterceptors,
  Res,
  UploadedFile,
} from '@nestjs/common';
import * as fs from 'fs';
import { CreateCvtechDTO } from './dtos/cvtech-dtos';

import { CvtechService } from './cvtech.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import 'dotenv/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';

@Controller('api/cvtech')
@UseInterceptors(CustomCacheInterceptor)
export class CvtechController {
  constructor(private cvtechservice: CvtechService) {}

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  //   Role.SuperAdmin,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  // )
  @Post('/')
  async addCvtech(@Body() CreateCvtechDTO: CreateCvtechDTO) {
    const cvtech = await this.cvtechservice.addCvtech(CreateCvtechDTO);
    return cvtech;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  //   Role.SuperAdmin,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  // )
  @Post('/pdf')
  async Cvtechpdf(@Body() body: any, @Res() res) {
    const cvtech = await this.cvtechservice.Cvtechpdf(body);
    res.sendFile(cvtech, {
      root: process.env.UPLOAD_LOCATION + '/',
    });
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id')
  async UpdateCvtech(
    @Param('id') id: string,
    @Body() CvtechDTO: CreateCvtechDTO,
  ) {
    const Cvtech = await this.cvtechservice.updateCvtech(id, CvtechDTO);
    if (Cvtech) return Cvtech;
    else throw new NotFoundException('Cvtech does not exixt');
  }
  @Put('/:id/qualification/:qualificationId')
  async updateCvTechQualif(
    @Param('id') id: string,
    @Param('qualificationId') qualificationId: string,
  ) {
    const Cvtech = await this.cvtechservice.updateCvTechQualif(
      id,
      qualificationId,
    );
    if (Cvtech) return Cvtech;
    else throw new NotFoundException('Cvtech does not exixt');
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  // )
  @Delete('/:id')
  async DeleteCvtech(@Param('id') id: string) {
    const Cvtech = await this.cvtechservice.deleteCvtech(id);
    if (!Cvtech) throw new NotFoundException('Cvtech does not exist!');
    return { message: 'Cvtech DELETED ' };
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  // )
  @Get('/')
  async findCvtech() {
    const cvtech = await this.cvtechservice.findCvtech();
    if (!cvtech) throw new NotFoundException('CvTech does not exist!');
    return cvtech;
  }

  @Get('/offer/:id')
  async findRecCvByOffer(@Param('id') id: string) {
    const cvtech = await this.cvtechservice.findRecCv(id);
    if (!cvtech) throw new NotFoundException('CvTech does not exist!');
    return cvtech;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  // )
  @Get('/:id')
  async findCvtechById(@Param('id') id: string) {
    const cvtech = await this.cvtechservice.findCvtechById(id);
    if (!cvtech) throw new NotFoundException('Cvtech does not exist!');
    return cvtech;
  }

  @Get('/user/:id')
  async findCvtechByUserId(@Param('id') id: string) {
    const cvtech = await this.cvtechservice.findCvtechByUserId(id);
    if (!cvtech) throw new NotFoundException('Cvtech does not exist!');
    return cvtech;
  }

  //@UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin, Role.CompanyMember)
  @Get('/normalize/:cvname')
  async getCVData(@Param('cvname') cvname: string) {
    const cvtech = await this.cvtechservice.getCVData(cvname);
    if (!cvtech) throw new NotFoundException('Cvtech does not exist!');
    return cvtech;
  }

  @Post('/extract/buffer')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile()
    file: any,
    @Res() res: Response,
  ) {
    const data = await this.cvtechservice.getCVDataExt(file.buffer);
    res.status(200).send({ message: 'success', data });
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  // )
  @Put('/status/:id/:status')
  async updateCvtechstatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const cra = await this.cvtechservice.updateCvtechstatus(id, status);
    if (!cra) throw new NotFoundException('Cvtech does not exist!');
    return cra;
  }
}
