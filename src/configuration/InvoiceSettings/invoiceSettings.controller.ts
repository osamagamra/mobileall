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
import { InvoiceSettingsService } from 'src/configuration/InvoiceSettings/invoiceSettings.service';
import {
  invoiceSettings,
  purchaseorderList,
} from 'src/configuration/InvoiceSettings/dtos/invoiceSettingsDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/invoicesettings')
@UseInterceptors(CustomCacheInterceptor)
export class InvoiceSettingsController {
  constructor(private invoiceSettingsService: InvoiceSettingsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddInvoiceSettings(@Body() invoiceSettingsDTO: invoiceSettings) {
    const invoiceSettings =
      await this.invoiceSettingsService.saveinvoiceSettings(invoiceSettingsDTO);
    return invoiceSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateInvoiceSettings(
    @Param('id') id: string,
    @Body() invoiceSettingsDTO: invoiceSettings,
  ) {
    const invoiceSettings =
      await this.invoiceSettingsService.updateinvoiceSettings(
        id,
        invoiceSettingsDTO,
      );
    return invoiceSettings;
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
  @Get('/')
  async getinvoiceSettings() {
    const invoiceSettings =
      await this.invoiceSettingsService.findAllinvoiceSettings();
    return invoiceSettings;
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
  @Get('/enabled')
  async getinvoiceSettingsEnabled() {
    const invoiceSettings =
      await this.invoiceSettingsService.findinvoiceSettingsEnabled();
    return invoiceSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/addPO')
  async addinvoiceSettingsPurOrder(@Body() userPo: purchaseorderList) {
    const invoiceSettings =
      await this.invoiceSettingsService.addinvoiceSettingsPurOrder(userPo);
    return invoiceSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteinvoiceSettings(@Param('id') id: string) {
    const invoiceSettings =
      await this.invoiceSettingsService.deleteinvoiceSettings(id);
    if (!invoiceSettings)
      throw new NotFoundException('invoiceSettings does not exist!');
    return { message: 'invoiceSettings DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.invoiceSettingsService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
