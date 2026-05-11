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
  HttpException,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { EndOfOfferProcessService } from 'src/endOfOfferProcess/endOfOfferProcess.service';
import { EndOfOfferProcessDTO } from 'src/endOfOfferProcess/dtos/EndOfOfferProcessDTO';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/endOfOfferProcess')
@UseInterceptors(CustomCacheInterceptor)
export class EndOfOfferProcessController {
  constructor(private EndOfOfferProcessService: EndOfOfferProcessService) {}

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
  async addendOfOfferProcess(
    @Body() EndOfOfferProcessDTO: EndOfOfferProcessDTO,
  ) {
    const EndOfOfferProcess =
      await this.EndOfOfferProcessService.addendOfOfferProcess(
        EndOfOfferProcessDTO,
      );
    if (!EndOfOfferProcess) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return EndOfOfferProcess;
    }
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/Admin')
  async addendOfOfferProcessUserByAdmin(
    @Body() EndOfOfferProcessDTO: EndOfOfferProcessDTO,
  ) {
    const EndOfOfferProcess =
      await this.EndOfOfferProcessService.addendOfOfferProcessUserByAdmin(
        EndOfOfferProcessDTO,
      );
    if (!EndOfOfferProcess) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return EndOfOfferProcess;
    }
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
  @Get('/:userId')
  async getByUserId(@Param('userId') userId: string) {
    const EndOfOfferProcess = await this.EndOfOfferProcessService.getByUserId(
      userId,
    );
    if (!EndOfOfferProcess)
      throw new NotFoundException('EndOfOfferProcess does not exist!');
    return EndOfOfferProcess;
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
  @Get('/valid/:userId')
  async getValidByUserId(@Param('userId') userId: string) {
    const EndOfOfferProcess =
      await this.EndOfOfferProcessService.getValidByUserId(userId);
    if (!EndOfOfferProcess)
      throw new NotFoundException('EndOfOfferProcess does not exist!');
    return EndOfOfferProcess;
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
  @Put('/:userId/:status')
  async UpdateStatus(
    @Param('userId') userId: string,
    @Param('status') status: string,
    @Body() descriptionAdmin: any,
  ) {
    const EndOfOfferProcess = await this.EndOfOfferProcessService.UpdateStatus(
      userId,
      status,
      descriptionAdmin,
    );
    if (!EndOfOfferProcess)
      throw new NotFoundException('EndOfOfferProcess does not exist!');
    return EndOfOfferProcess;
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
  async getAll() {
    const EndOfOfferProcess = await this.EndOfOfferProcessService.getAll();
    if (!EndOfOfferProcess)
      throw new NotFoundException('EndOfOfferProcess does not exist!');
    return EndOfOfferProcess;
  }
}
