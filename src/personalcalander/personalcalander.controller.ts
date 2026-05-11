import { Controller, UseInterceptors } from '@nestjs/common';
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
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { event, calendarDTO } from './dtos/personalcalander.dto';

import { PersonalcalanderService } from './personalcalander.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/personalcalender')
@UseInterceptors(CustomCacheInterceptor)
export class PersonalcalanderController {
  constructor(private PersonalcalanderService: PersonalcalanderService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyAdmin,
    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Post('/')
  async Addcalander(@Body() calendarDTO: calendarDTO) {
    const calander = await this.PersonalcalanderService.addPersonalcalander(
      calendarDTO,
    );
    return calander;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CompanyAdmin,
    Role.CandidatMember,
  )
  @Get('/')
  async getcalander() {
    const calander = await this.PersonalcalanderService.findAllcalander();
    return calander;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CompanyAdmin,
    Role.CandidatMember,
  )
  @Put('/:id')
  async updatepersonalcalander(
    @Param('id') id: string,
    @Body() calendarDTO: calendarDTO,
  ) {
    const calander = await this.PersonalcalanderService.updatepersonalcalander(
      id,
      calendarDTO,
    );
    if (!calander) throw new NotFoundException('calander does not exist!');
    return calander;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CompanyAdmin,
    Role.CandidatMember,
  )
  @Get('/:userId')
  async getCalendarByUserId(@Param('userId') userId: string) {
    const calander = await this.PersonalcalanderService.findCalendarByUserId(
      userId,
    );
    if (!calander) throw new NotFoundException('Calender does not exist!');
    return calander;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Delete('/:id')
  async DeleteCRA(@Param('id') id: string) {
    const calander = await this.PersonalcalanderService.deletecalander(id);
    if (!calander) throw new NotFoundException('calander does not exist!');
    return { message: 'calander DELETED ' };
  }
}
