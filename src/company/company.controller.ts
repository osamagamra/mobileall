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
import { CreateCompanyDTO } from './dtos/company-dtos';

import { CompanyService } from './company.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/company')
@UseInterceptors(CustomCacheInterceptor)
export class CompanyController {
  constructor(private companyService: CompanyService) {}

  // @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/')
  async addCompany(@Body() CreateCompanyDTO: CreateCompanyDTO) {
    const company = await this.companyService.addCompany(CreateCompanyDTO);
    return company;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/:id')
  async updateCompany(
    @Param('id') id: string,
    @Body() CompanyDTO: CreateCompanyDTO,
  ) {
    const company = await this.companyService.updateCompany(id, CompanyDTO);
    if (!company) throw new NotFoundException('Company does not exixt');
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async deleteCompany(@Param('id') id: string) {
    const Company = await this.companyService.deleteCompany(id);
    if (!Company) throw new NotFoundException('Company does not exist!');
    return { message: 'Company DELETED ' };
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/name/:name')
  async getCompanyByname(@Param('name') name: string) {
    const company = await this.companyService.findCompany(name);
    if (!company) throw new NotFoundException('company does not exist!');
    return company;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/')
  async findCompanys() {
    const company = await this.companyService.findCompanys();
    if (!company) throw new NotFoundException('company does not exist!');
    return company;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/myCompany/:id')
  async findMyCompanys(@Param('id') id: string) {
    const company = await this.companyService.findMyCompanys(id);
    if (!company) throw new NotFoundException('company does not exist!');
    return company;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/byCriteria')
  async findCompanyByCriteria(@Body() filter: any) {
    const company = await this.companyService.findCompanyByCriteria(filter);
    if (!company) throw new NotFoundException('company does not exist!');
    return company;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/:id')
  async findCompanyById(@Param('id') id: string) {
    const company = await this.companyService.findCompanyById(id);
    if (!company) throw new NotFoundException('company does not exist!');
    return company;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.companyService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
