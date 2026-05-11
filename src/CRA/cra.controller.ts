import { Controller, Ip, Query, Req, UseInterceptors } from '@nestjs/common';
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
import { activity, craDTO } from './dtos/craDTO';
import { CRAService } from './cra.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/cra')
@UseInterceptors(CustomCacheInterceptor)
export class CRAController {
  constructor(private CRAService: CRAService) {}

  @Get('/relCRA/:month')
  async findNotReqCRAs(@Param('month') month: string) {
    const cra = await this.CRAService.findNotReqCRAs(month);
    return cra;
  }

  @Get('/dataSimul/:userId/:nbdays/:month/:amountToSave/:amountToWithdraw')
  async getdataSimul(
    @Param('userId') userId: string,
    @Param('nbdays') nbdays: string,
    @Param('month') month: string,
    @Param('amountToSave') amountToSave: string,
    @Param('amountToWithdraw') amountToWithdraw: string,
  ) {
    const cra = await this.CRAService.getdataSimul(
      userId,
      nbdays,
      month,
      amountToSave,
      amountToWithdraw,
    );
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/')
  async AddCRA(@Body() craDTO: craDTO) {
    const cra = await this.CRAService.addcra(craDTO);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/month/:month')
  async findAllCRAByMonth(@Param('month') month: string) {
    const cra = await this.CRAService.findAllCRAByMonth(month);
    return cra;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('addVps/month/:month')
  async UpdateAllVp(@Param('month') month: string) {
    const cra = await this.CRAService.UpdateAllVp(month);
    return cra;
  }

  @Post('updateVpDataByUserId/month/:month/:userId')
  async UpdateVpDataByUserId(
    @Param('month') month: string,
    @Param('userId') userId: string,
  ) {
    const cra = await this.CRAService.UpdateVpDataByUserId(month, userId);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('addVp/:user/month/:month')
  async UpdateVpByUser(
    @Param('user') userId: string,
    @Param('month') month: string,
  ) {
    const cra = await this.CRAService.UpdateVpByUser(userId, month);
    return cra;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/ByFilter')
  async findAllCRAByFilter(@Body() filter: any) {
    const cra = await this.CRAService.findAllCRAByFilter(filter);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/monthAndUser')
  async findAllCRAByMonthsAndUserIds(@Body() filter: any) {
    const cra = await this.CRAService.findAllCRAByMonthsAndUserIds(filter);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/')
  async getCRA() {
    const cra = await this.CRAService.findAllCRA();
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/all/:userid')
  async getCRAByUserID(@Param('userid') userid: string) {
    const cra = await this.CRAService.findAllCRAByUserId(userid);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/CRA/NBDays/:userId/:month')
  async getMonthNBDaysWorkedStatus(
    @Param('userId') userid: string,
    @Param('month') month: string,
  ) {
    const cra = await this.CRAService.getMonthNBDaysWorkedStatus(userid, month);
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id')
  async UpdateCRA(@Param('id') id: string, @Body() craDTO: craDTO) {
    const cra = await this.CRAService.updatecra(id, craDTO);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/updatecraClient/:id')
  async updatecraClient(@Param('id') id: string, @Body() craDTO: craDTO) {
    const cra = await this.CRAService.updatecraClient(id, craDTO?.craFileUrl);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @Put('/updateSatusClient/:id/:status')
  updateClientStatus(
    @Param('id') id: string,
    @Param('status') status: string,

    @Body() body: { clientSignature?: string },
    @Ip() ip: string, // NestJS decorator
    @Req() req: Request, // to read forwarded headers
  ) {
    const xff = req.headers['x-forwarded-for'];
    const realIp =
      (typeof xff === 'string' && xff.length ? xff.split(',')[0].trim() : '') ||
      (typeof req.headers['x-real-ip'] === 'string'
        ? req.headers['x-real-ip']
        : '') ||
      ip;

    return this.CRAService.updateSatusClient(
      id,
      status,
      body.clientSignature,
      realIp,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/status/:id/:status')
  async updatecrastatus(
    @Param('id') id: string,
    @Param('status') status: string,
    @Body() body: { description: string; BCid: string },
  ) {
    const cra = await this.CRAService.updatecrastatus(
      id,
      status,
      body.description,
      body.BCid,
    );
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/invoice/:id/:invoice')
  async updatecralinkInvoice(
    @Param('id') id: string,
    @Param('invoice') invoice: string,
  ) {
    const cra = await this.CRAService.updatecralinkInvoice(id, invoice);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/request/:id')
  async updateCRArequest(
    @Param('id') id: string,
    @Body()
    body: {
      descriptionCRA: string;
      usedamount: string;
      usedperday: string;
      addreservesupp: string;
      signature: string;
      totalTickets: string;
      craFileUrl: string;
    },
  ) {
    const cra = await this.CRAService.updateCRArequest(id, body);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/previousCRA/:id/:val')
  async UpdatepreviousCRA(
    @Param('id') id: string,
    @Param('val') val: boolean,
    @Body()
    body: {
      status: string;
      month: string;
    },
  ) {
    const cra = await this.CRAService.updateCRAPreviousRequest(
      id,
      val,
      body.status,
      body.month,
    );
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/increment/relance/:userId/:month')
  async incrementCRARelanceByUserId(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const cra = await this.CRAService.incrementCRARelanceByUserId(
      userId,
      month,
    );
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/Nbdays/:userId')
  async findNbDaysCRAByUserId(@Param('userId') userId: string) {
    const cra = await this.CRAService.findNbDaysCRAByUserId(userId);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/byMonth/:userId/:month')
  async getCRAByUserId(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const cra = await this.CRAService.findCRAByUserId(userId, month);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/user')
  async findCRAByUserIdAndMonth(
    @Body()
    body: {
      userId: string;
      month: string;
    },
  ) {
    const cra = await this.CRAService.findCRAByUserIdAndMonth(
      body.userId,
      body.month,
    );
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/supp')
  async findCRABySuppIdAndMonth(
    @Body()
    body: {
      userId: string;
      month: string;
    },
  ) {
    const cra = await this.CRAService.findCRABySuppIdAndMonth(
      body.userId,
      body.month,
    );
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return cra;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/current/:userId')
  async getCurrentMonthNBDaysWorkedStatus(@Param('userId') userId: string) {
    const res = await this.CRAService.getCurrentMonthNBDaysWorkedStatus(userId);
    return res;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/current/:userId/:month')
  async getCurrentMonthNBDaysWorkedStatusByMonth(
    @Param('userId') userId: string,
    @Param('month') month: string,
  ) {
    const res = await this.CRAService.getCurrentMonthNBDaysWorkedStatusByMonth(
      userId,
      month,
    );
    return res;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Delete('/:id')
  async DeleteCRA(@Param('id') id: string) {
    const cra = await this.CRAService.deleteCRA(id);
    if (!cra) throw new NotFoundException('CRA does not exist!');
    return { message: 'CRA DELETED ' };
  }

  @Get('fr')
  frWorkingDays(
    @Query('dateStart') dateStart: string,
    @Query('dateEnd') dateEnd: string,
    // @Query('type') type?: 'ouvrable' | 'ouvre',
    @Query('userId') userId?: string,
    @Query('returnDates') returnDates?: string,
  ) {
    return this.CRAService.getFrWorkingDaysWithUserCra({
      dateStart,
      dateEnd,
      type: 'ouvre',
      userId,
      returnDates: returnDates === '1' || returnDates === 'true',
    });
  }
}
