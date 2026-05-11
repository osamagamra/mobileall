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
  UploadedFile,
} from '@nestjs/common';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { variableDePaieConfigService } from './variableDePaieConfig.service';
import { variableDePaieConfigDto } from './variableDePaieConfigDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/variableDePaieConfig')
@UseInterceptors(CustomCacheInterceptor)
export class variableDePaieConfigController {
  constructor(
    private variableDePaieConfigService: variableDePaieConfigService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Post('/')
  async addCooptation(
    @Body() variableDePaieConfigDto: variableDePaieConfigDto,
  ) {
    const appliaction =
      await this.variableDePaieConfigService.addvariableDePaieConfig(
        variableDePaieConfigDto,
      );
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('/')
  async getvariableDePaieConfig() {
    const appliaction =
      await this.variableDePaieConfigService.findvariableDePaieConfig();
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('/:id')
  async findvariableDePaieConfigById(@Param('id') id: string) {
    const appliaction =
      await this.variableDePaieConfigService.findvariableDePaieConfigById(id);
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('/user/:id')
  async getvariableDePaieConfigByUserId(@Param('id') id: string) {
    const appliaction =
      await this.variableDePaieConfigService.findvariableDePaieConfigByUserId(
        id,
      );
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Put('/:id/:userId/:status')
  async UpdatevariableDePaieConfigStatus(
    @Param('id') id: string,
    @Param('status') status: string,
    @Param('userId') userId: string,
  ) {
    const appliaction =
      await this.variableDePaieConfigService.UpdatevariableDePaieConfigStatus(
        id,
        status,
        userId,
      );
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Put('/:id')
  async UpdatevariableDePaieConfig(
    @Param('id') id: string,
    @Body() variableDePaieConfigDto: variableDePaieConfigDto,
  ) {
    const appliaction =
      await this.variableDePaieConfigService.UpdatevariableDePaieConfig(
        id,
        variableDePaieConfigDto,
      );
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Delete('/:id')
  async DeletevariableDePaieConfig(@Param('id') id: string) {
    const appliaction =
      await this.variableDePaieConfigService.DeletevariableDePaieConfig(id);
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.variableDePaieConfigService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
