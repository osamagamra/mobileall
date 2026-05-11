import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CagnotteService } from './cagnotte.service';
import { Cagnotte, Prime } from './dtos/cagnotte.DTO';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/cagnotte')
@UseInterceptors(CustomCacheInterceptor)
export class CagnotteController {
  constructor(private CagnotteService: CagnotteService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:userId/:month')
  async UpdateCagnotte(
    @Param('userId') userId: string,
    @Param('month') month: string,
    @Body() body: Cagnotte,
  ) {
    const Cagnotte = await this.CagnotteService.updateCagnotte(
      userId,
      month,
      body,
    );
    return Cagnotte;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/updateManualy/:userId/:month')
  async updateCagnotteManualy(
    @Param('userId') userId: string,
    @Param('month') month: string,
    @Body() body: any,
  ) {
    const Cagnotte = await this.CagnotteService.updateCagnotteManualy(
      userId,
      month,
      body,
    );
    return Cagnotte;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/deleteManualy/:userId/:month/:userIdToDelete/:typeAllowedToDelete')
  async deleteCagnotteManualy(
    @Param('userId') userId: string,
    @Param('month') month: string,
    @Param('userIdToDelete') userIdToDelete: string,
    @Param('typeAllowedToDelete') typeAllowedToDelete: string,
  ) {
    const Cagnotte = await this.CagnotteService.deleteCagnotteManualy(
      userId,
      month,
      userIdToDelete,
      typeAllowedToDelete,
    );
    return Cagnotte;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:userId/:month/:status')
  async UpdatePaymentCagnotte(
    @Param('userId') userId: string,
    @Param('month') month: string,
    @Param('status') status: string,
  ) {
    const Cagnotte = await this.CagnotteService.UpdatePaymentCagnotte(
      userId,
      month,
      status,
    );
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/job/run/manual/generateAllCagnott')
  async runcagnotteJob() {
    const Cagnotte = await this.CagnotteService.runcagnotteJob();
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/prime/cagnotte/:userId/:month')
  async UpdatePrimeCagnotte(
    @Param('userId') userId: string,
    @Param('month') month: string,
    @Body(
      new ValidationPipe({
        transform: false,
        whitelist: false,
        forbidNonWhitelisted: false,
      }),
    )
    body: Prime,
  ) {
    const Cagnotte = await this.CagnotteService.UpdatePrimeCagnotte(
      userId,
      month,
      body,
    );
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/admin/kpi/:month')
  async getAdminKPI(@Param('month') month: string) {
    const Cagnotte = await this.CagnotteService.getAdminKPI(month);
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/:userId/:month')
  async GetCagnotteByUserid(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const Cagnotte = await this.CagnotteService.getCagnotteByUserId(
      userId,
      month,
    );
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/KPI/user/:userId')
  async getCagnotteByUserIdKPI(@Param('userId') userId: string) {
    const Cagnotte = await this.CagnotteService.getCagnotteByUserIdKPI(userId);
    return Cagnotte;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/KPI/user/:userId/:month')
  async getCagnotteByUserIdMonthKPI(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const Cagnotte = await this.CagnotteService.getCagnotteByUserIdMonthKPI(
      userId,
      month,
    );
    return Cagnotte ?? {};
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/admin/list/:month')
  async getListCagnotte(@Param('month') month: string) {
    const Cagnotte = await this.CagnotteService.getListCagnotte(month);
    return Cagnotte;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async getList() {
    const Cagnotte = await this.CagnotteService.getList();
    return Cagnotte;
  }
}
