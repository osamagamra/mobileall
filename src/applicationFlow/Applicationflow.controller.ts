import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { CreateApplicationFlowDTO } from 'src/applicationFlow/dtos/Applicationflow.dto';

import { ApplicationFlowService } from 'src/applicationFlow/Applicationflow.service';
import { UseGuards } from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/applicationflow')
@UseInterceptors(CustomCacheInterceptor)
export class ApplicationFlowController {
  constructor(private ApplicationflowService: ApplicationFlowService) { }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addApplicationFlow(
    @Body() CreateApplicationFlowDTO: CreateApplicationFlowDTO,
  ) {
    const Applicationflow =
      await this.ApplicationflowService.addApplicationFlow(
        CreateApplicationFlowDTO,
      );
    return Applicationflow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateApplicationFlow(
    @Param('id') id: string,
    @Body() CreateApplicationFlowDTO: CreateApplicationFlowDTO,
  ) {
    const Applicationflow =
      await this.ApplicationflowService.updateApplicationFlow(
        id,
        CreateApplicationFlowDTO,
      );
    if (!Applicationflow)
      throw new NotFoundException('ApplicationFlow does not exixt');

    return Applicationflow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async deleteApplicationFlow(@Param('id') id: string) {
    const Applicationflow =
      await this.ApplicationflowService.deleteApplicationFlow(id);
    if (!Applicationflow)
      throw new NotFoundException('Applicationflow does not exist!');
    return { message: 'Applicationflow DELETED ' };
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
  async findApplicationFlows() {
    const Applicationflow =
      await this.ApplicationflowService.findApplicationFlows();
    if (!Applicationflow)
      throw new NotFoundException('Applicationflow does not exist!');
    return Applicationflow;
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
  @Get('/:id')
  async findApplicationFlowById(@Param('id') id: string) {
    const Applicationflow =
      await this.ApplicationflowService.findApplicationFlowById(id);
    if (!Applicationflow)
      throw new NotFoundException('Applicationflow does not exist!');
    return Applicationflow;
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
  @Get('/company/:companyId')
  async findApplicationFlowByCompanyId(@Param('companyId') companyId: string) {
    const Applicationflow =
      await this.ApplicationflowService.findApplicationFlowByCompanyId(
        companyId,
      );
    if (!Applicationflow)
      throw new NotFoundException('Applicationflow does not exist!');

    return Applicationflow;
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
  @Post('/companyName')
  async getFlowBycompanyName(@Body() filter: any) {
    const searchnavbar =
      await this.ApplicationflowService.findFlowByCompanyName(filter);
    if (!searchnavbar) throw new NotFoundException('Flow does not exist!');
    return searchnavbar;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.ApplicationflowService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
