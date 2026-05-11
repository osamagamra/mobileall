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
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { notifConfigService } from './notifConfig.service';
import { notifConfigDto } from './notifConfigDTO';
import { CacheInterceptor } from '@nestjs/cache-manager';

@Controller('api/notifConfig')
@UseInterceptors(CacheInterceptor)
export class notifConfigController {
  constructor(private notifConfigService: notifConfigService) {}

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
  async getnotifConfig() {
    const notifConfig = await this.notifConfigService.findnotifConfig();
    return notifConfig;
  }
  @Post('/')
  async addorUpdatenotifConfig(@Body() data: notifConfigDto) {
    const notifConfig = await this.notifConfigService.addorUpdatenotifConfig(
      data,
    );
    return notifConfig;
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
  async findnotifConfigById(@Param('id') id: string) {
    const notifConfig = await this.notifConfigService.findnotifConfigById(id);
    return notifConfig;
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
  async getnotifConfigByUserId(@Param('id') id: string) {
    const notifConfig = await this.notifConfigService.findnotifConfigByUserId(
      id,
    );
    return notifConfig;
  }
}
