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
import { QualificationsService } from './qualification.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { Qualifications } from './qualification.schema';

@Controller('api/Qualifications')
@UseInterceptors(CustomCacheInterceptor)
export class QualificationsController {
  constructor(private QualificationsService: QualificationsService) {}

  //************************************ qualification ******************************************************* */

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Post('/')
  async addqualification(@Body() qualification: any) {
    const role = await this.QualificationsService.addqualification(
      qualification,
    );
    return role;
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
  )
  @Delete('/:id')
  async Deletequalification(@Param('id') id: string) {
    const qualification = await this.QualificationsService.deletequalification(
      id,
    );
    if (!qualification)
      throw new NotFoundException('qualification does not exist!');
    return { message: 'qualification DELETED ' };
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
  )
  @Post('/filter')
  async findqualification(@Body() qualifi: any) {
    const qualification = await this.QualificationsService.findqualification(
      qualifi,
    );
    if (!qualification)
      throw new NotFoundException('qualification does not exist!');
    return qualification;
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
  )
  @Post('/userId/:id')
  async findqualificationByID(@Param('id') id: string, @Body() qualifi: any) {
    const qualification =
      await this.QualificationsService.findqualificationByID(id, qualifi);
    if (!qualification)
      throw new NotFoundException('qualification does not exist!');
    return qualification;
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
  )
  @Put('/:id')
  async updatequalification(@Param('id') id: string, @Body() qualifi: any) {
    const uqualification = await this.QualificationsService.updatequalification(
      id,
      qualifi,
    );
    if (!uqualification)
      throw new NotFoundException('qualification does not exist!');
    return uqualification;
  }
}
