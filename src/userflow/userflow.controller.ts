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
import { CreateUserflowDTO, flow } from './dtos/userflow.dto';

import { UserflowService } from './userflow.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/userflow')
@UseInterceptors(CustomCacheInterceptor)
export class UserflowController {
  constructor(private userflowService: UserflowService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/')
  async addUserflow(@Body() CreateUserflowDTO: CreateUserflowDTO) {
    const Userflow = await this.userflowService.addUserflow(CreateUserflowDTO);
    return Userflow;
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
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/:id')
  async updateUserflow(
    @Param('id') id: string,
    @Body() CreateUserflowDTO: CreateUserflowDTO,
  ) {
    const Userflow = await this.userflowService.updateUserflow(
      id,
      CreateUserflowDTO,
    );
    if (!Userflow) throw new NotFoundException('Userflow does not exixt');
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
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/run/:cooptationId/:taskname/:order')
  async updateUserflowByOrderandName(
    @Param('cooptationId') cooptationId: string,
    @Param('taskname') taskname: string,
    @Param('order') order: string,
    @Body() flow: flow,
  ) {
    const Userflow = await this.userflowService.updateUserflowByOrderandName(
      cooptationId,
      taskname,
      order,
      flow,
    );
    if (!Userflow) throw new NotFoundException('Userflow does not exixt');
    return Userflow;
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
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Delete('/:id')
  async deleteUserflow(@Param('id') id: string) {
    const Userflow = await this.userflowService.deleteUserflow(id);
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');
    return { message: 'Userflow DELETED ' };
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
  async findUserflows() {
    const Userflow = await this.userflowService.findUserflows();
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');
    return Userflow;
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
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/addCompany/:companyId/:userId/:cooptationId')
  async addOrUpdateUserflowByOfferId(
    @Param('cooptationId') cooptationId: string,
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    const Userflow = await this.userflowService.addOrUpdateUserflowByOfferId(
      cooptationId,
      companyId,
      userId,
    );
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');
    return Userflow;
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
  async findUserflowById(@Param('id') id: string) {
    const Userflow = await this.userflowService.findUserflowById(id);
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');
    return Userflow;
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
  @Get('/company/:companyId')
  async findUserflowByCompanyId(@Param('companyId') companyId: string) {
    const Userflow = await this.userflowService.findUserflowByCompanyId(
      companyId,
    );
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');

    return Userflow;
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
  @Get('/coopt/:cooptId')
  async findUserflowByCoopId(@Param('cooptId') cooptId: string) {
    const Userflow = await this.userflowService.findUserflowByCoopId(cooptId);
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');

    return Userflow;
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
  @Get('/user/:userId')
  async findUserflowByUserId(@Param('userId') userId: string) {
    const Userflow = await this.userflowService.findUserflowByUserId(userId);
    if (!Userflow) throw new NotFoundException('Userflow does not exist!');

    return Userflow;
  }
}
