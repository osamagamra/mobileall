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

import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RecSystemService } from './recSystem.service';
import { CreateRecSystemDTO } from './dtos/recSystem-dto';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/recSystem')
@UseInterceptors(CustomCacheInterceptor)
export class RecSystemController {
  constructor(private RecSystemService: RecSystemService) {}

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
  async addRecSystem(@Body() createRecSystemDTO: CreateRecSystemDTO) {
    const offer = await this.RecSystemService.addRecSystem(createRecSystemDTO);
    return offer;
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
    const offer = await this.RecSystemService.getByUserId(userId);
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }
}
