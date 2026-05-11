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
import { VariableDePaieService } from './variableDePaie.service';
import { VariableDePaieDto } from './variableDePaieDTO';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('api/VariableDePaie')
//@UseInterceptors(CustomCacheInterceptor)
export class VariableDePaieController {
  constructor(private VariableDePaieService: VariableDePaieService) {}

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
  async addCooptation(@Body() VariableDePaieDto: VariableDePaieDto) {
    const appliaction = await this.VariableDePaieService.addVariableDePaie(
      VariableDePaieDto,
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
  async DeleteVariableDePaie(@Param('id') id: string) {
    const appliaction = await this.VariableDePaieService.DeleteVariableDePaie(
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
  @Get('/')
  async getVariableDePaie() {
    const appliaction = await this.VariableDePaieService.findVariableDePaie();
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
  @Post('/byFilter')
  async findVariableDePaieByFilter(@Body() filter: any) {
    const variableDePaie =
      await this.VariableDePaieService.findVariableDePaieByFilter(filter);
    return variableDePaie;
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
  async findVariableDePaieById(@Param('id') id: string) {
    const appliaction = await this.VariableDePaieService.findVariableDePaieById(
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
  @Get('/user/:id')
  async getVariableDePaieByUserId(@Param('id') id: string) {
    const appliaction =
      await this.VariableDePaieService.findVariableDePaieByUserId(id);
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
  @Get('/user/:id/:month')
  async getVariableDePaieByUserIdAndMonth(
    @Param('id') id: string,
    @Param('month') month: string,
  ) {
    const appliaction =
      await this.VariableDePaieService.findVariableDePaieByUserIdAndMonth(
        id,
        month,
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
  @Get('/user/:id/valid/:month')
  async getVariableDePaieByUserIdAndMonthValid(
    @Param('id') id: string,
    @Param('month') month: string,
  ) {
    const appliaction =
      await this.VariableDePaieService.getVariableDePaieByUserIdAndMonthValid(
        id,
        month,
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
  @Put('/updateStatus/:id/:status')
  async UpdateVariableDePaieStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const appliaction =
      await this.VariableDePaieService.UpdateVariableDePaieStatus(id, status);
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
  @Put('/updateSentStatus/:id/:status')
  async UpdateVariableDePaieSentStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const appliaction =
      await this.VariableDePaieService.UpdateVariableDePaieSentStatus(
        id,
        status,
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
  async UpdateVariableDePaie(
    @Param('id') id: string,
    @Body() VariableDePaieDto: VariableDePaieDto,
  ) {
    const appliaction = await this.VariableDePaieService.UpdateVariableDePaie(
      id,
      VariableDePaieDto,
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
  @Put('/update/noteFrais')
  async UpdateVariableDePaieFrais(@Body() noteFrais: any) {
    const appliaction =
      await this.VariableDePaieService.UpdateVariableDePaieFrais(noteFrais);
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const listUserAdded = await this.VariableDePaieService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
