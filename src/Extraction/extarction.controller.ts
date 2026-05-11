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
import { ExtarctionService } from 'src/Extraction/extarction.service';
import { ExtarctionDTO } from 'src/Extraction/dtos/extarctionDTO';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/extarction')
@UseInterceptors(CustomCacheInterceptor)
export class ExtarctionController {
  constructor(private ExtarctionService: ExtarctionService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
    Role.CompanyAdmin,
  )
  @Post('/')
  async addExtarction(@Body() ExtarctionDTO: ExtarctionDTO) {
    const Extarction = await this.ExtarctionService.addExtarction(
      ExtarctionDTO,
    );
    return Extarction;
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
    Role.CompanyAdmin,
  )
  @Get('/')
  async getExtarction() {
    const Extarction = await this.ExtarctionService.findExtarction();
    return Extarction;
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
    Role.CompanyAdmin,
  )
  @Get('/:id')
  async getExtarctionByUserid(@Param('id') id: string) {
    const Extarction = await this.ExtarctionService.getExtarctionByUserid(id);
    return Extarction;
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
    Role.CompanyAdmin,
  )
  @Put('/:id')
  async UpdateExtarction(
    @Param('id') id: string,
    @Body() ExtarctionDTO: ExtarctionDTO,
  ) {
    const Extarction = await this.ExtarctionService.updateExtarction(
      id,
      ExtarctionDTO,
    );
    if (!Extarction) throw new NotFoundException('Extarction does not exist!');
    return Extarction;
  }
}
