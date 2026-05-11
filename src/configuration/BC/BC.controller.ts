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
import { BC } from 'src/configuration/BC/dtos/BC.DTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { BCService } from './BC.service';

@Controller('api/boncmd')
@UseInterceptors(CustomCacheInterceptor)
export class BCController {
  constructor(private BCService: BCService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddBC(@Body() BCDTO: BC) {
    const BC = await this.BCService.saveBC(BCDTO);
    return BC;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/byfilters')
  async findBCByFilters(@Body() filters: any) {
    const BC = await this.BCService.findBCByFilters(filters);
    return BC;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/valid/byuserid/:userId')
  async findBCValidByUserId(@Param('userId') userId: string) {
    const BC = await this.BCService.findBCValidByUserId(userId);
    return BC;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateBC(@Param('id') id: string, @Body() BCDTO: BC) {
    const BC = await this.BCService.updateBC(id, BCDTO);
    return BC;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/daysinworking/all')
  async updateBCdaysInWorkingALL() {
    const BC = await this.BCService.updateBCdaysInWorkingALL();
    return BC;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:status/:id')
  async UpdateBCStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const BC = await this.BCService.updateBCStatus(id, status);
    return BC;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/extract/:bcname')
  async getBCdata(@Param('bcname') bcname: string) {
    const bc = await this.BCService.getBCdata(bcname);
    if (!bc) throw new NotFoundException('bc does not exist!');
    return bc;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async getBC() {
    const BC = await this.BCService.findAllBC();
    return BC;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteBC(@Param('id') id: string) {
    const BC = await this.BCService.deleteBC(id);
    if (!BC) throw new NotFoundException('BC does not exist!');
    return BC;
  }
}
