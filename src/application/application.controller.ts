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
} from '@nestjs/common';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { ApplicationService } from 'src/application/application.service';
import { ApplicationDto } from 'src/application/applicationDto';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/application')
@UseInterceptors(CustomCacheInterceptor)
export class ApplicationController {
  constructor(private applicationService: ApplicationService) {}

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
  @Post('/')
  async addApplication(@Body() ApplicationDto: ApplicationDto) {
    const appliaction = await this.applicationService.addApplication(
      ApplicationDto,
    );
    return appliaction;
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
  @Post('/ByFilter')
  async getappByFilter(@Body() filter: any) {
    const app = await this.applicationService.findappByFilter(filter);
    if (!app) throw new NotFoundException('Application does not exist!');
    return app;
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
  @Post('/list')
  async addApplicationList(@Body() ApplicationDto: any[]) {
    const appliaction = await this.applicationService.addApplicationList(
      ApplicationDto,
    );
    return appliaction;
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
  async getApplication() {
    const appliaction = await this.applicationService.findApplication();
    return appliaction;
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
  @Get('/:id')
  async getApplicationByUserId(@Param('id') id: string) {
    const appliaction = await this.applicationService.findApplicationByUserId(
      id,
    );
    return appliaction;
  }

  @Get('/company/:id')
  async findApplicationByCompany(@Param('id') id: string) {
    const appliaction = await this.applicationService.findApplicationByCompany(
      id,
    );
    return appliaction;
  }

  @Get('/offer/:id')
  async findApplicationByOffer(@Param('id') id: string) {
    const appliaction = await this.applicationService.findApplicationByOffer(
      id,
    );
    return appliaction;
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
  @Put('/status/:id/:userId/:status')
  async UpdateApplicationCompanyStatus(
    @Param('id') id: string,
    @Param('status') status: string,
    @Param('userId') userId: string,
    @Body() rejectionReason: any,
  ) {
    const appliaction =
      await this.applicationService.UpdateApplicationCompanyStatus(
        id,
        status,
        userId,
        rejectionReason,
      );
    return appliaction;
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
  @Put('/:id/:userId/:status')
  async UpdateApplicationStatus(
    @Param('id') id: string,
    @Param('status') status: string,
    @Param('userId') userId: string,
  ) {
    const appliaction = await this.applicationService.UpdateApplicationStatus(
      id,
      status,
      userId,
    );
    return appliaction;
  }
}
