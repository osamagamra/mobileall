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
  Ip,
  Headers,
  Req,
  UseInterceptors,
  Query,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { IpInfoDataService } from './IpInfoData.service';
import { IpInfo } from './IpInfoDataDTO';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { IpInfoData } from './IpInfoData.schema';

@Controller('api/IpInfoData')
@UseInterceptors(CustomCacheInterceptor)
export class IpInfoDataController {
  constructor(private IpInfoDataService: IpInfoDataService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addIpInfoData(@Body() IpInfoDataDto: IpInfo) {
    const appliaction = await this.IpInfoDataService.addIpInfoData(
      IpInfoDataDto,
    );
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/bycriteria')
  async getIpInfoDatasyTitle(
    @Body() filter: { limit: number; userId: string },
  ) {
    const IpInfoDatas = await this.IpInfoDataService.findIpInfoDatabycriteria(
      filter,
    );
    if (!IpInfoDatas)
      throw new NotFoundException('IpInfoDatas does not exist!');
    return IpInfoDatas;
  }
}
