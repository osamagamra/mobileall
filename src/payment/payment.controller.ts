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
import { paymentDTO } from './dtos/paymentDto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { PaymentService } from './payment.service';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/payment')
@UseInterceptors(CustomCacheInterceptor)
export class PaymentController {
  constructor(private paymentService: PaymentService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
  )
  @Post('/')
  async Addpayment(@Body() paymentDto: paymentDTO) {
    const payment = await this.paymentService.addpayment(paymentDto);
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
  )
  @Get('/')
  async getpayments() {
    const payment = await this.paymentService.findpayments();
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
  )
  @Get('/my/:id')
  async getmypayments(@Param('id') id: string) {
    const payment = await this.paymentService.findMypayments(id);
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id/status/:status/:updatedBy')
  async updatepaymentStatus(
    @Param('id') id: string,
    @Param('status') status: string,
    @Param('updatedBy') updatedBy: string,
    @Body() body: { desc: string },
  ) {
    const payment = await this.paymentService.updatepaymentStatus(
      id,
      status,
      updatedBy,
      body.desc,
    );
    if (!payment) throw new NotFoundException('payment does not exist!');
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async Updatepayment(@Param('id') id: string, @Body() paymentDto: paymentDTO) {
    const payment = await this.paymentService.updatepayment(id, paymentDto);
    if (!payment) throw new NotFoundException('payment does not exist!');
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
  )
  @Get('/:id')
  async getpayment(@Param('id') id: string) {
    const payment = await this.paymentService.findpayment(id);
    if (!payment) throw new NotFoundException('payment does not exist!');
    return payment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async Deletepayment(@Param('id') id: string) {
    const payment = await this.paymentService.deletepayment(id);
    if (!payment) throw new NotFoundException('payment does not exist!');
    return { message: 'payment DELETED ' };
  }
}
