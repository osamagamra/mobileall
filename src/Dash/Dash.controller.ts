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
import { DashService } from './Dash.service';
import { DashDto } from './DashDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/Dash')
@UseInterceptors(CustomCacheInterceptor)
export class DashController {
  constructor(private DashService: DashService) {}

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
  async addCooptation(@Body() DashDto: DashDto) {
    const appliaction = await this.DashService.addDash(DashDto);
    return appliaction;
  }

  @Get('/')
  async getDash() {
    const appliaction = await this.DashService.findDash();
    return appliaction;
  }

  @Post('/filter')
  async findDashByFilter(@Body() filter: any) {
    const appliaction = await this.DashService.findDashByFilterAll(filter);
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
  async UpdateDash(@Param('id') id: string, @Body() DashDto: DashDto) {
    const appliaction = await this.DashService.UpdateDash(id, DashDto);
    return appliaction;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  // )
  @Delete('/:id')
  async DeleteDash(@Param('id') id: string) {
    const appliaction = await this.DashService.DeleteDash(id);
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.DashService.BackUp(fileBuffer.toString());
    return listUserAdded;
  }
}
