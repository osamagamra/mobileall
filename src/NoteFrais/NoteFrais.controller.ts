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
import { CreateNoteFraisDTO } from './dtos/NoteFrais-dto';

import { NoteFraisService } from './NoteFrais.service';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/NoteFrais')
@UseInterceptors(CustomCacheInterceptor)
export class NoteFraisController {
  constructor(private NoteFraisService: NoteFraisService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/byfilter')
  async findInvoiceByFilters(@Body() filters: any) {
    const invoice = await this.NoteFraisService.findNoteFraisByFilter(filters);
    return invoice;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/')
  async addNoteFrais(@Body() CreateNoteFraisDTO: CreateNoteFraisDTO) {
    const NoteFrais = await this.NoteFraisService.addNoteFrais(
      CreateNoteFraisDTO,
    );
    return NoteFrais;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id')
  async UpdateNoteFrais(
    @Param('id') id: string,
    @Body() NoteFraisDTO: CreateNoteFraisDTO,
  ) {
    const NoteFrais = await this.NoteFraisService.updateNoteFrais(
      id,
      NoteFraisDTO,
    );
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exixt');
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Delete('/:id')
  async DeleteNoteFrais(@Param('id') id: string) {
    const NoteFrais = await this.NoteFraisService.deleteNoteFrais(id);
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return { message: 'NoteFrais DELETED ' };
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
  @Post('/user/:userId/byfilter')
  async findNoteFraisByUserIdByFilter(
    @Body() filters: any,
    @Param('userId') userId: string,
  ) {
    const NoteFrais = await this.NoteFraisService.findNoteFraisByUserIdByFilter(
      filters,
      userId,
    );
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  @Get('/user/:userId')
  async getNoteFraisByUserId(@Param('userId') userId: string) {
    const NoteFrais = await this.NoteFraisService.findNoteFraisByUserId(userId);
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  @Get('/user/latest/:userId')
  async getNoteFraisByUserIdLatest(@Param('userId') userId: string) {
    const NoteFrais = await this.NoteFraisService.findNoteFraisByUserIdLatest(
      userId,
    );
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
  }

  @Get('/user/latest/:userId/:type')
  async findNoteFraisByUserIdTypeLatest(
    @Param('userId') userId: string,
    @Param('type') type: string,
  ) {
    const NoteFrais =
      await this.NoteFraisService.findNoteFraisByUserIdTypeLatest(userId, type);
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  @Get('/user/month/:userId/:month')
  async findNoteFraisByUserAndMonthValid(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const NoteFrais =
      await this.NoteFraisService.findNoteFraisByUserAndMonthValid(
        userId,
        month,
      );
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  @Get('/user/month/rec/:userId/:month')
  async findNoteFraisByUserAndMonth(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const NoteFrais = await this.NoteFraisService.findNoteFraisByUserAndMonth(
      userId,
      month,
    );
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  async findNoteFraiss() {
    const NoteFrais = await this.NoteFraisService.findNoteFraiss();
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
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
  async findNoteFraisById(@Param('id') id: string) {
    const NoteFrais = await this.NoteFraisService.findNoteFraisById(id);
    if (!NoteFrais) throw new NotFoundException('NoteFrais does not exist!');
    return NoteFrais;
  }
}
