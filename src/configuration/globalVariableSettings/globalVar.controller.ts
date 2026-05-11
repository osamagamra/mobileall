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
import { globalVarDTO } from './dtos/globalVarDTO';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { GlobalVarService } from './globalVar.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/globalVar')
@UseInterceptors(CustomCacheInterceptor)
export class GlobalVarController {
  constructor(private globalVarService: GlobalVarService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/')
  async AddglobalVar(@Body() globalVarDTO: globalVarDTO) {
    const globalVar = await this.globalVarService.saveglobalVar(globalVarDTO);
    return globalVar;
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
  async getglobalVar() {
    const globalVar = await this.globalVarService.findAllglobalVar();
    return globalVar;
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
  @Get('/:module')
  async getglobalVarBymodule(@Param('module') module: string) {
    const globalVar = await this.globalVarService.findglobalVarBymodule(module);
    return globalVar;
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
  @Post('/title')
  async getRGPDByTitle(@Body() filter: any) {
    const globalVar = await this.globalVarService.getallGVByTitle(filter);
    if (!globalVar) throw new NotFoundException('Gv does not exist!');
    return globalVar;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteglobalVar(@Param('id') id: string) {
    const globalVar = await this.globalVarService.deleteglobalVar(id);
    if (!globalVar) throw new NotFoundException('globalVar does not exist!');
    return { message: 'globalVar DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.globalVarService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
