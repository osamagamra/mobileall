import { Controller, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import {
  Get,
  Post,
  Body,
  UseGuards,
  Put,
  Param,
  NotFoundException,
  Delete,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { parListDTO } from './dtos/parListDTO';
import { ParListService } from './parList.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/parlist')
@UseInterceptors(CustomCacheInterceptor)
export class ParListController {
  constructor(private ParListService: ParListService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddParList(@Body() parListDTO: parListDTO) {
    const parList = await this.ParListService.addparList(parListDTO);
    return parList;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //   Role.Member,
  //   Role.Guest,
  //   Role.CompanyPartner,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  // )
  @Get('/')
  async getParList() {
    const parList = await this.ParListService.findAllParList();
    return parList;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/byCriteria')
  async findParlistByCriteria(@Body() filter: any) {
    const parList = await this.ParListService.findParlistByCriteria(filter);
    if (!parList) throw new NotFoundException('parList does not exist!');
    return parList;
  }

  @Post('/DupParList/:id')
  async DupParList(@Param('id') id: string) {
    const parList = await this.ParListService.DupParList(id);
    if (!parList) throw new NotFoundException('parList does not exist!');
    return parList;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin, Role.CompanyMember)
  @Put('/:id')
  async UpdateParList(@Param('id') id: string, @Body() parListDTO: parListDTO) {
    const parList = await this.ParListService.updateparLists(id, parListDTO);
    if (!parList) throw new NotFoundException('ParList does not exist!');
    return parList;
  }

  // @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CompanyAdmin,
  //   Role.CompanyMember,
  // )
  @Get('/:parcode')
  async getParListByParcode(@Param('parcode') parcode: string) {
    const parList = await this.ParListService.findParListByParcode(parcode);
    if (!parList) throw new NotFoundException('ParList does not exist!');
    return parList;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin, Role.CompanyMember)
  @Delete('/:id')
  async DeleteParList(@Param('id') id: string) {
    const parList = await this.ParListService.deleteParList(id);
    if (!parList) throw new NotFoundException('ParList does not exist!');
    return { message: 'ParList DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const data = fileBuffer.toString();
    const listUserAdded = await this.ParListService.BackUp(data);
    return listUserAdded;
  }
}
