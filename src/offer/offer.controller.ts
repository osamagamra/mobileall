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
  UploadedFile,
} from '@nestjs/common';
import { CreateOfferDTO } from './dtos/offer-dto';

import { OfferService } from './offer.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/offers')
@UseInterceptors(CustomCacheInterceptor)
export class OfferController {
  constructor(private offerService: OfferService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyAdmin,
    Role.CompanyMember,
  )
  @Post('/addoffer')
  async addoffer(@Body() createOfferDTO: CreateOfferDTO) {
    const offer = await this.offerService.addOffer(createOfferDTO);
    return offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
  )
  @Put('/offer/:id')
  async UpdateOffer(@Param('id') id: string, @Body() OfferDTO: CreateOfferDTO) {
    const Offer = await this.offerService.updateOffer(id, OfferDTO);
    if (!Offer) throw new NotFoundException('Offer does not exixt');
    return Offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CompanyAdmin,
    Role.CompanyMember,
  )
  @Put('/offer/:id/:userId')
  async updateOfferListUser(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    const Offer = await this.offerService.updateOfferListUser(id, userId);
    if (!Offer) throw new NotFoundException('Offer does not exixt');
    return Offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyAdmin,
    Role.CompanyMember,
  )
  @Put('/offer/status/:id/:status')
  async updateOfferStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const Offer = await this.offerService.updateOfferStatus(id, status);
    if (!Offer) throw new NotFoundException('Offer does not exixt');
    return Offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin, Role.CompanyMember)
  @Delete('/delete/:id')
  async DeleteOffer(@Param('id') id: string) {
    const Offer = await this.offerService.deleteOffer(id);
    if (!Offer) throw new NotFoundException('offer does not exist!');
    return { message: 'Offer DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/')
  async findOffers() {
    const offer = await this.offerService.findOffers();
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyAdmin,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/')
  async findOffersByCriteria(@Body() filter: any) {
    const offer = await this.offerService.findOffersByCriteria(filter);
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }

  @Post('/ByFilters')
  async findOffersUserByCriteria(@Body() filter: any) {
    const offer = await this.offerService.findOffersUserByCriteria(filter);
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/:cat')
  async findOffersByCat(@Param('cat') cat: string) {
    const offer = await this.offerService.findOffersByCat(cat);
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyAdmin,
    Role.CompanyCandidat,
  )
  @Get('/company/:companyId')
  async findOfferByCompanyId(@Param('companyId') companyId: string) {
    const offer = await this.offerService.findOfferByCompanyId(companyId);
    if (!offer) throw new NotFoundException('Offer does not exist!');

    return offer;
  }

  @Get('/offer/:id')
  async findOfferById(@Param('id') id: string) {
    const offer = await this.offerService.findOfferById(id);
    if (!offer) throw new NotFoundException('Offer does not exist!');
    return offer;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const data = fileBuffer.toString();
    const listUserAdded = await this.offerService.BackUp(data);
    return listUserAdded;
  }
}
