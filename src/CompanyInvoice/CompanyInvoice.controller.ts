import { Controller, UploadedFile, UseInterceptors } from '@nestjs/common';
import {
  Request,
  Get,
  Post,
  Body,
  UseGuards,
  Put,
  Param,
  NotFoundException,
  Delete,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { CompanyInvoiceService } from './CompanyInvoice.service';
import { CompanyInvoice } from './dtos/CompanyInvoiceDTO';

@Controller('api/companyInvoice')
@UseInterceptors(CustomCacheInterceptor)
export class CompanyInvoiceController {
  constructor(private CompanyInvoiceService: CompanyInvoiceService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/')
  async AddCompanyInvoice(@Body() CompanyInvoiceDTO: CompanyInvoice) {
    const CompanyInvoice = await this.CompanyInvoiceService.saveCompanyInvoice(
      CompanyInvoiceDTO,
    );
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/:id')
  async UpdateCompanyInvoice(
    @Param('id') id: string,
    @Body() CompanyInvoiceDTO: CompanyInvoice,
  ) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.updateCompanyInvoice(
        id,
        CompanyInvoiceDTO,
      );
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/extract/:fileName')
  async getCompanyInvoicedata(@Param('fileName') fileName: string) {
    const bc = await this.CompanyInvoiceService.getCompanyInvoicedata(fileName);
    if (!bc) throw new NotFoundException('SuppInvoice does not exist!');
    return bc;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/')
  async getCompanyInvoice() {
    const CompanyInvoice =
      await this.CompanyInvoiceService.findAllCompanyInvoice();
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/byFilter')
  async findCompanyInvoiceByFilter(@Body() filter: any) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.findCompanyInvoiceByFilter(filter);
    return CompanyInvoice;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/status/byFilter')
  async findCompanyInvoiceStatus(@Body() filter: any) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.findCompanyInvoiceStatus(filter);
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/client/:client')
  async findAllCompanyInvoiceByClient(@Param('client') client: string) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.findAllCompanyInvoiceByClient(client);
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/intervenant/:intervenant')
  async findAllCompanyInvoiceByintervenant(
    @Param('intervenant') intervenant: string,
  ) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.findAllCompanyInvoiceByintervenant(
        intervenant,
      );
    return CompanyInvoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Delete('/:id')
  async DeleteCompanyInvoice(@Param('id') id: string) {
    const CompanyInvoice =
      await this.CompanyInvoiceService.deleteCompanyInvoice(id);
    if (!CompanyInvoice)
      throw new NotFoundException('CompanyInvoice does not exist!');
    return CompanyInvoice;
  }
}
