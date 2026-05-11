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
import { CreatefeedBackDTO } from './dtos/feedBack-dtos';

import { feedBackService } from './feedBack.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/feedBack')
@UseInterceptors(CustomCacheInterceptor)
export class feedBackController {
  constructor(private feedBackservice: feedBackService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.CompanyCandidat,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Post('/:userId')
  async addfeedBack(
    @Body() CreatefeedBackDTO: CreatefeedBackDTO,
    @Param('userId') userId: string,
  ) {
    const feedBack = await this.feedBackservice.addfeedBack(
      CreatefeedBackDTO,
      userId,
    );
    return feedBack;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/:userId')
  async findfeedBack(@Param('userId') userId: string) {
    const feedBack = await this.feedBackservice.findfeedBack(userId);
    if (!feedBack) throw new NotFoundException('feedBack does not exist!');
    return feedBack;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Delete('/:id')
  async DeletefeedBack(@Param('id') id: string) {
    const feedBack = await this.feedBackservice.DeletefeedBack(id);
    if (!feedBack) throw new NotFoundException('feedBack does not exist!');
    return feedBack;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Put('/:id')
  async ResponsefeedBack(
    @Param('id') id: string,
    @Body() { response }: { response: string },
  ) {
    const feedBack = await this.feedBackservice.ResponsefeedBack(id, response);
    if (!feedBack) throw new NotFoundException('feedBack does not exist!');
    return feedBack;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/')
  async findfeedBacks() {
    const feedBack = await this.feedBackservice.findfeedBacks();
    if (!feedBack) throw new NotFoundException('feedBack does not exist!');
    return feedBack;
  }
}
