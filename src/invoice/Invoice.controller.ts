import {
  Controller,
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
  UseInterceptors,
} from '@nestjs/common';
import { InvoiceService } from 'src/invoice/Invoice.service';
import { InvoiceDto } from 'src/invoice/InvoiceDto';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import * as moment from 'moment';

@Controller('api/invoice')
@UseInterceptors(CustomCacheInterceptor)
export class InvoiceController {
  constructor(private InvoiceService: InvoiceService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Post('/')
  async addInvoice(@Body() Invoice: InvoiceDto) {
    const invoice = await this.InvoiceService.addInvoice(Invoice);
    return invoice;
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
  )
  @Post('/fromCra/single')
  async addinvoiceFromCra(@Body() cra: any) {
    const invoice = await this.InvoiceService.addinvoiceFromCra(cra, false);
    return invoice;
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
  )
  @Post('/invoices')
  async addInvoices(@Body() invoices: InvoiceDto[]) {
    const invoice = await this.InvoiceService.addInvoices(invoices);
    return invoice;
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
  )
  @Post('/validate/invoices')
  async addInvoicesAndValidateCRA(@Body() invoices: InvoiceDto[]) {
    const invoice = await this.InvoiceService.addInvoicesAndValidateCRA(
      invoices,
    );
    return invoice;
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
  )
  @Put('/:id')
  async UpdateInvoice(@Param('id') id: string, @Body() Invoice: InvoiceDto) {
    const invoice = await this.InvoiceService.UpdateInvoice(id, Invoice);
    return invoice;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async deleteInvoice(@Param('id') id: string) {
    const invoice = await this.InvoiceService.deleteInvoice(id);
    return invoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/updateStatusPay/:status')
  async updateStatusPayMany(
    @Param('status') statuspay: string,
    @Body() InvoicesIDs: string[],
  ) {
    const invoice = await this.InvoiceService.updateStatusPayMany(
      statuspay,
      InvoicesIDs,
    );
    return invoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async findInvoice() {
    const invoice = await this.InvoiceService.findInvoice();
    return invoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/byfilters')
  async findInvoiceByFilters(@Body() filters: any) {
    const invoice = await this.InvoiceService.findInvoiceByFilters(filters);
    return invoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('user/:id/:month')
  async findInvoiceByUserIdAnddateFact(
    @Param('month') month: string,
    @Param('id') id: string,
  ) {
    const invoice = await this.InvoiceService.findInvoiceByUserIdAnddateFact(
      month,
      id,
    );
    return invoice;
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
  )
  @Get('/:id')
  async findInvoiceById(@Param('id') id: string) {
    const invoice = await this.InvoiceService.findInvoiceById(id);
    return invoice;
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
  )
  @Get('/bymonth/:month')
  async findInvoiceByUserId(@Param('month') month: string) {
    const invoice = await this.InvoiceService.findInvoiceByUserId(month);
    return invoice;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //   Role.Member, Role.Guest,

  //   Role.CompanyPartner,
  // )

  @Get('/stat/:userId')
  async findUserInvoices(@Param('userId') userId: string) {
    const invoice = await this.InvoiceService.findUserInvoices(userId);
    return invoice;
  }

  // @Get('/marge/portage/:userId/:month')
  // async findUsersMarge(
  //   @Param('userId') userId: string,
  //   @Param('month') month: string,
  // ) {
  //   const invoice = await this.InvoiceService.findUsersMarge(userId, month,in);
  //   return invoice;
  // }
  // @Get('/marge/freelance/:userId/:month')
  // async findUsersMargeFreelance(
  //   @Param('userId') userId: string,
  //   @Param('month') month: string,
  // ) {
  //   const invoice = await this.InvoiceService.findUsersMargeFreelance(
  //     userId,
  //     month,
  //   );
  //   return invoice;
  // }

  @Get('/marge/:month/type/:type')
  async findUserCompanyMarge(
    @Param('month') month: string,
    @Param('type') type: string,
  ) {
    const invoice = await this.InvoiceService.findUserCompanyMargePromise(
      month,
      type,
    );
    return invoice;
  }

  @Get('/marge-dash/Dash/type/All')
  async findUserCompanyMargePromiseAddinDashAll() {
    const invoice =
      await this.InvoiceService.findUserCompanyMargePromiseAddinDashAll();
    return invoice;
  }
  @Get('/marge/DE/:year')
  async findUserCompanyMargeDE(@Param('year') year: string) {
    const invoice = await this.InvoiceService.findUserCompanyMargeDE(year);
    return invoice;
  }

  @Get('/debug/marge-brut/:month')
  async debugMargeBrut(@Param('month') month: string) {
    return this.InvoiceService.findUserCompanyMargeBrutDetail(month);
  }

  @Get('/marge-dash/Dash/type/All/actu')
  async findUserCompanyMargeAddinDashByMonth() {
    const month = moment().format('YYYY-MM');
    const monthOld = moment().subtract(1, 'month').format('YYYY-MM');
    const invoice =
      await this.InvoiceService.findUserCompanyMargeAddinDashByMonth(month);
    const invoiceOld =
      await this.InvoiceService.findUserCompanyMargeAddinDashByMonth(monthOld);
    return { invoice, invoiceOld };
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
    const CompanyInvoice = await this.InvoiceService.findInvoiceStatus(filter);
    return CompanyInvoice;
  }
}
