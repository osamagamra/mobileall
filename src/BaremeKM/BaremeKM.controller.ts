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
import { CreateBaremeKMDTO } from './dtos/BaremeKM-dto';

import { BaremeKMService } from './BaremeKM.service';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/BaremeKM')
//@UseInterceptors(CustomCacheInterceptor)
export class BaremeKMController {
  constructor(private BaremeKMService: BaremeKMService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addBaremeKM(@Body() CreateBaremeKMDTO: CreateBaremeKMDTO) {
    const BaremeKM = await this.BaremeKMService.addBaremeKM(CreateBaremeKMDTO);
    return BaremeKM;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateBaremeKM(
    @Param('id') id: string,
    @Body() BaremeKMDTO: CreateBaremeKMDTO,
  ) {
    const BaremeKM = await this.BaremeKMService.updateBaremeKM(id, BaremeKMDTO);
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exixt');
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteBaremeKM(@Param('id') id: string) {
    const BaremeKM = await this.BaremeKMService.deleteBaremeKM(id);
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return { message: 'BaremeKM DELETED ' };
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
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/title/:title')
  async getBaremeKMByTitle(@Param('title') title: string) {
    const BaremeKM = await this.BaremeKMService.findBaremeKM(title);
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return BaremeKM;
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
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
   @Post('/title')
  async getKMByTitle(@Body() filter: any) {
    const BaremeKM = await this.BaremeKMService.findKMByTitle(filter);
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return BaremeKM;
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
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/')
  async findBaremeKMs() {
    const BaremeKM = await this.BaremeKMService.findBaremeKMs();
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return BaremeKM;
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
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/:id')
  async findBaremeKMById(@Param('id') id: string) {
    const BaremeKM = await this.BaremeKMService.findBaremeKMById(id);
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return BaremeKM;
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
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/valid/only')
  async findBaremeKMValid() {
    const BaremeKM = await this.BaremeKMService.findBaremeKMValid();
    if (!BaremeKM) throw new NotFoundException('BaremeKM does not exist!');
    return BaremeKM;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.BaremeKMService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
