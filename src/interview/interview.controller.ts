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
} from '@nestjs/common';
import { CreateInterviewDTO } from './dtos/interview-dtos';

import { InterviewService } from './interview.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/interview')
@UseInterceptors(CustomCacheInterceptor)
export class InterviewController {
  constructor(private interviewService: InterviewService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/addinterview')
  async addinterview(@Body() createInterviewDTO: CreateInterviewDTO) {
    const Interview = await this.interviewService.addInterview(
      createInterviewDTO,
    );
    return Interview;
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
  async findInterView() {
    const Interview = await this.interviewService.findInterview();
    if (!Interview) throw new NotFoundException('interview does not exist!');
    return Interview;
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
  @Put('/UpdateInterview/:id')
  async Updateinterview(
    @Param('id') id: string,
    @Body() createInterviewDTO: CreateInterviewDTO,
  ) {
    const Interview = await this.interviewService.updateInterview(
      id,
      createInterviewDTO,
    );
    if (!Interview) throw new NotFoundException('Interview does not exixt');
    return Interview;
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
  @Put('/UpdateInterview/:id/:status')
  async updateInterviewStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const Interview = await this.interviewService.updateInterviewStatus(
      id,
      status,
    );
    if (!Interview) throw new NotFoundException('Interview does not exixt');
    return Interview;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/delete/:id')
  async DeleteInterview(@Param('id') id: string) {
    const Interview = await this.interviewService.deleteInterview(id);
    if (!Interview) throw new NotFoundException('Interview does not exist!');
    return { message: 'Interview DELETED ' };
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
  @Get('/interview/:id')
  async findInterviewById(@Param('id') id: string) {
    const Interview = await this.interviewService.findInterviewById(id);
    if (!Interview) throw new NotFoundException('Interview does not exist!');
    return Interview;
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
  @Get('/interviewcandidat/:userid')
  async findInterviewByuserid(@Param('userid') userId: string) {
    const Interview = await this.interviewService.findInterviewByuserid(userId);
    if (!Interview) throw new NotFoundException('Interview does not exist!');
    return Interview;
  }
}
