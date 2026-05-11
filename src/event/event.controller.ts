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
import * as moment from 'moment';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CreateEventDTO } from './dtos/event-dto';

import { EventService } from './event.service';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/event')
@UseInterceptors(CustomCacheInterceptor)
export class EventController {
  constructor(private eventService: EventService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addEvent(@Body() CreateEventDTO: CreateEventDTO) {
    const event = await this.eventService.addEvent(CreateEventDTO);
    return event;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateEvent(@Param('id') id: string, @Body() EventDTO: CreateEventDTO) {
    const event = await this.eventService.updateEvent(id, EventDTO);
    if (!event) throw new NotFoundException('Event does not exixt');
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteEvent(@Param('id') id: string) {
    const Event = await this.eventService.deleteEvent(id);
    if (!Event) throw new NotFoundException('Event does not exist!');
    return { message: 'Event DELETED ' };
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
  @Get('/title/:title')
  async getEventByTitle(@Param('title') title: string) {
    const event = await this.eventService.findEvent(title);
    if (!event) throw new NotFoundException('Event does not exist!');
    return event;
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
  @Get('/event')
  async getCurrentEvents() {
    const event = await this.eventService.getCurrentEvents();
    if (!event) throw new NotFoundException('there is no Event to day!');
    return event;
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
  async findEvents() {
    const event = await this.eventService.findEvents();
    if (!event) throw new NotFoundException('event does not exist!');
    return event;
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
  async findEventById(@Param('id') id: string) {
    const event = await this.eventService.findEventById(id);
    if (!event) throw new NotFoundException('Event does not exist!');
    return event;
  }
}
