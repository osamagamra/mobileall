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
import { CreateMyCvtechDTO } from './dtos/MyCvtech-dtos';

import { MyCvtechService } from './MyCvtech.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/MyCvtech')
@UseInterceptors(CustomCacheInterceptor)
export class MyCvtechController {
  constructor(private MyCvtechservice: MyCvtechService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
    Role.CompanyCandidat,
  )
  @Post('/:userId')
  async addMyCvtech(
    @Body() CreateMyCvtechDTO: CreateMyCvtechDTO,
    @Param('userId') userId: string,
  ) {
    const MyCvtech = await this.MyCvtechservice.addMyCvtech(
      CreateMyCvtechDTO,
      userId,
    );
    return MyCvtech;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/:userId')
  async findMyCvtech(@Param('userId') userId: string) {
    const MyCvtech = await this.MyCvtechservice.findMyCvtech(userId);
    if (!MyCvtech) throw new NotFoundException('MyCvtech does not exist!');
    return MyCvtech;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Delete('/:userId/:id')
  async DeleteMyCvtech(
    @Param('userId') userId: string,
    @Param('id') id: string,
  ) {
    const MyCvtech = await this.MyCvtechservice.DeleteMyCvtech(userId, id);
    if (!MyCvtech) throw new NotFoundException('MyCvtech does not exist!');
    return MyCvtech;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/:id')
  async findMyCvtechById(@Param('id') id: string) {
    const MyCvtech = await this.MyCvtechservice.findMyCvtechById(id);
    if (!MyCvtech) throw new NotFoundException('MyCvtech does not exist!');
    return MyCvtech;
  }
}
