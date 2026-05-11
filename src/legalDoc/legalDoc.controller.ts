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
import { legalDocService } from './legalDoc.service';
import { legalDocDto } from './legalDocDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/legalDoc')
@UseInterceptors(CustomCacheInterceptor)
export class legalDocController {
  constructor(private legalDocService: legalDocService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/')
  async addlegalDoc(@Body() legalDocDto: legalDocDto) {
    const appliaction = await this.legalDocService.addlegalDoc(legalDocDto);
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/')
  async getlegalDoc() {
    const appliaction = await this.legalDocService.findlegalDoc();
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/ByFilter')
  async findlegalDocByFilter(@Body() filter: any) {
    const appliaction = await this.legalDocService.findlegalDocByFilter(filter);
    return appliaction;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/user/:id')
  async findlegalDocByUserId(@Param('id') id: string) {
    const appliaction = await this.legalDocService.findlegalDocByUserId(id);
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/:id')
  async UpdatelegalDoc(
    @Param('id') id: string,
    @Body() legalDocDto: legalDocDto,
  ) {
    const appliaction = await this.legalDocService.UpdatelegalDoc(
      id,
      legalDocDto,
    );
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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete('/:id')
  async DeletelegalDoc(@Param('id') id: string) {
    const appliaction = await this.legalDocService.DeletelegalDoc(id);
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.legalDocService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
