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
  UploadedFile,
} from '@nestjs/common';
import * as moment from 'moment';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';

import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CompteResDTO, CoutDTO } from './dtos/compte-res-dto';
import { FileInterceptor } from '@nestjs/platform-express';
import * as xlsx from 'xlsx';
import { CompteResService } from './compte-res.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/compteresultat')
@UseInterceptors(CustomCacheInterceptor)
export class CompteResController {
  constructor(private CompteResService: CompteResService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/user/workingDays')
  async getUsersWorkingDays(@Body() filter: any) {
    const userData = await this.CompteResService.getUsersWorkingDays(filter);
    if (!userData) throw new NotFoundException(' does not exist!');
    return userData;
  }
  @Get('/add/DashCompRes/:year')
  async AddCompResDashAll(@Param('year') year: string) {
    const userData = await this.CompteResService.AddCompResDashAll(year);
    if (!userData) throw new NotFoundException(' does not exist!');
    return userData;
  }

  //@UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Get('/user/summary/:month')
  async getUsersWithStatus(@Param('month') month: string) {
    const userData = await this.CompteResService.getUsersWithStatus(month);
    if (!userData) throw new NotFoundException(' does not exist!');
    return userData;
  }

  @Post('/Dash/compRes/:month')
  async AddCompResDash(@Param('month') month: string) {
    const userData = await this.CompteResService.AddCompResDash(month, true);
    if (!userData) throw new NotFoundException(' does not exist!');
    return userData;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/add/manual')
  async addCompteResManual(@Body() CoutDTO: CoutDTO) {
    const CompteRes = await this.CompteResService.addCompteRes(CoutDTO);
    return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/add/uploadauto')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const workbook = xlsx.read(file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(worksheet, {
      header: [
        'matricule',
        'username',
        'brut',
        'chargesalariale',
        'chargepatronale',
        'coutglobal',
        'pas',
        'netpayer',
        // 'nbjourtravailler',
        // 'tjm',
        // 'fraispro',
        // 'fraisgestion',

        // 'provisionreservutilise',
        // 'provisionreservepargne',
        // 'chargessup',
        // 'chargessuplabel',
        // 'HNO',
        // 'Astreinte',
        // 'reservesup',
        // 'reservesuplabel',
      ], //set header 1 to get 2d array for each line in
    });
    const listUserAdded = await this.CompteResService.addListeCompteRes(data);
    return listUserAdded;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Put('/edit/recalculate/:matricule/:month')
  async UpdateCompteRes(
    @Param('matricule') matricule: string,
    @Param('month') month: string,
    @Body()
    body: {
      brut: string;
      chargesalariale: string;
      chargepatronale: string;
      coutglobal: string;
      pas: string;
      netpayer: string;

      nbjourtravailler: string;
      tjmFactLabel: string;
      tjm: string;
      fraispro: string;
      fraisgestion: string;
      provisionreservutilise: string;
      provisionreservepargne: string;
      chargessup: string;
      chargessuplabel: string;
      HNO: string;
      cooptation: string;
      Astreinte: string;
      reservesup: string;
      reservesuplabel: string;
      ticketscadeaux: string;
    },
  ) {
    const CompteRes = await this.CompteResService.updateCoutAndRecalculate(
      matricule,
      month,
      body,
    );
    if (!CompteRes) throw new NotFoundException('CompteRes does not exixt');
    else return CompteRes;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Put('/edit/:matricule/:month')
  async UpdateCompteResFields(
    @Param('matricule') matricule: string,
    @Param('month') month: string,
    @Body()
    body: {
      tjmFactLabel: string;
      DESoldeCA: string;
      DEIDFC: string;
      SoldeCA: string;
      SoldeCALabel: string;
      provisionUtil: string;
      provisionEpargn: string;
      IDFC: string;
      soldeDispoUtil: string;
      soldeDispoUtilJR: string;
      DECumulChiffreAffaire: string;
      DECumulRemunerationBrut: string;
      DECumulRenumerationNetImpot: string;
      DESoldeDispUtil: string;
      DESoldeDispUtilTJM: string;
    },
  ) {
    const CompteRes = await this.CompteResService.UpdateCompteResFields(
      matricule,
      month,
      body,
    );
    if (!CompteRes) throw new NotFoundException('CompteRes does not exixt');
    else return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/month/:month')
  async findCompteRes(@Param('month') month: string) {
    const CompteRes = await this.CompteResService.findCompteRes(month);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/dash/month/:month')
  async findCompteResdash(@Param('month') month: string) {
    const CompteRes = await this.CompteResService.findCompteResdash(month);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/:id')
  async findCompteResById(@Param('id') id: string) {
    const CompteRes = await this.CompteResService.findCompteResById(id);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Post('/byFilter')
  async findCompteResByFilter(@Body() filter: any) {
    const CompteRes = await this.CompteResService.findCompteResByFilter(filter);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/user/:mat/:month')
  async findCompteResUser(
    @Param('mat') mat: string,
    @Param('month') month: string,
  ) {
    const CompteRes = await this.CompteResService.findCompteResUser(mat, month);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/user/latest/available/:mat')
  async findCompteResUserLatest(@Param('mat') mat: string) {
    const CompteRes = await this.CompteResService.findCompteResUserLatest(mat);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/statistic/user/:mat')
  async findAllCompteRes(@Param('mat') mat: string) {
    const CompteRes = await this.CompteResService.findAllCompteRes(mat);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }
  @Get('/')
  async getAllCompteRes() {
    const CompteRes = await this.CompteResService.getAllCompteRes();
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return CompteRes;
  }

  // eslint-disable-next-line @typescript-eslint/adjacent-overload-signatures
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async backup(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const data = fileBuffer.toString();
    const listUserAdded = await this.CompteResService.BackUp(data);
    return listUserAdded;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Delete('/:id')
  async DeleteCompteRes(@Param('id') id: string) {
    const CompteRes = await this.CompteResService.deleteCompteRes(id);
    if (!CompteRes) throw new NotFoundException('CompteRes does not exist!');
    return { message: 'CompteRes DELETED ' };
  }
}
