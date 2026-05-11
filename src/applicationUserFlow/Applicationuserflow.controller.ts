import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
} from '@nestjs/common';
import { UseGuards, UseInterceptors } from '@nestjs/common/decorators';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  CreateApplicationUserflowDTO,
  flow,
} from 'src/applicationUserFlow/dtos/Applicationuserflow.dto';

import { ApplicationUserflowService } from 'src/applicationUserFlow/Applicationuserflow.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/applicationuserflow')
@UseInterceptors(CustomCacheInterceptor)
export class ApplicationUserflowController {
  constructor(private ApplicationuserflowService: ApplicationUserflowService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addApplicationUserflow(
    @Body() CreateApplicationUserflowDTO: CreateApplicationUserflowDTO,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.addApplicationUserflow(
        CreateApplicationUserflowDTO,
      );
    return ApplicationUserflow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyAdmin,
  )
  @Put('/:id')
  async updateApplicationUserflow(
    @Param('id') id: string,
    @Body() CreateApplicationUserflowDTO: CreateApplicationUserflowDTO,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.updateApplicationUserflow(
        id,
        CreateApplicationUserflowDTO,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exixt');
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyAdmin,
  )
  @Put('/run/:applicationId/:taskname/:order')
  async updateApplicationUserflowByOrderandName(
    @Param('applicationId') applicationId: string,
    @Param('taskname') taskname: string,
    @Param('order') order: string,
    @Body() flow: flow,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.updateApplicationUserflowByOrderandName(
        applicationId,
        taskname,
        order,
        flow,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exixt');
    return ApplicationUserflow;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CompanyMember,
    Role.CompanyAdmin,
  )
  @Delete('/:id')
  async deleteApplicationUserflow(@Param('id') id: string) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.deleteApplicationUserflow(id);
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');
    return { message: 'ApplicationUserflow DELETED ' };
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
  )
  @Get('/')
  async findApplicationUserflows() {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.findApplicationUserflows();
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');
    return ApplicationUserflow;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyAdmin,
  )
  @Post('/addCompany/:companyId/:userId/:applicationId')
  async addOrUpdateApplicationUserflowByOfferId(
    @Param('applicationId') applicationId: string,
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.addOrUpdateApplicationUserflowByOfferId(
        applicationId,
        companyId,
        userId,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');
    return ApplicationUserflow;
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
  async findApplicationUserflowById(@Param('id') id: string) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.findApplicationUserflowById(id);
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');
    return ApplicationUserflow;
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
  @Get('/company/:companyId')
  async findApplicationUserflowByCompanyId(
    @Param('companyId') companyId: string,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.findApplicationUserflowByCompanyId(
        companyId,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');

    return ApplicationUserflow;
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
  @Get('/coopt/:applicationId')
  async findApplicationUserflowByCoopId(
    @Param('applicationId') applicationId: string,
  ) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.findApplicationUserflowByCoopId(
        applicationId,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');

    return ApplicationUserflow;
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
  @Get('/user/:userId')
  async findApplicationUserflowByUserId(@Param('userId') userId: string) {
    const ApplicationUserflow =
      await this.ApplicationuserflowService.findApplicationUserflowByUserId(
        userId,
      );
    if (!ApplicationUserflow)
      throw new NotFoundException('ApplicationUserflow does not exist!');

    return ApplicationUserflow;
  }
}
