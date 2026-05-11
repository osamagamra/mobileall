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
import { CreatedocumentsRDTO } from './dtos/documentsR-dtos';

import { DocumentsRService } from './documentsR.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/documentsR')
@UseInterceptors(CustomCacheInterceptor)
export class documentsRController {
  constructor(private documentsRservice: DocumentsRService) {}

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
  async adddocumentsR(
    @Body() CreatedocumentsRDTO: CreatedocumentsRDTO,
    @Param('userId') userId: string,
  ) {
    const documentsR = await this.documentsRservice.adddocumentsR(
      CreatedocumentsRDTO,
      userId,
    );
    return documentsR;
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
  async finddocumentsR(@Param('userId') userId: string) {
    const documentsR = await this.documentsRservice.finddocumentsR(userId);
    if (!documentsR) throw new NotFoundException('documentsR does not exist!');
    return documentsR;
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
  async DeletedocumentsR(@Param('id') id: string) {
    const documentsR = await this.documentsRservice.DeletedocumentsR(id);
    if (!documentsR) throw new NotFoundException('documentsR does not exist!');
    return documentsR;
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
  async ResponsedocumentsR(
    @Param('id') id: string,
    @Body() { response, file }: { response: string; file: string },
  ) {
    const documentsR = await this.documentsRservice.ResponsedocumentsR(
      id,
      response,
      file,
    );
    if (!documentsR) throw new NotFoundException('documentsR does not exist!');
    return documentsR;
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
  @Put('/isOpened/:id')
  async UpdateIsOpeneddocumentsR(@Param('id') id: string) {
    const documentsR = await this.documentsRservice.UpdateIsOpeneddocumentsR(
      id,
    );
    if (!documentsR) throw new NotFoundException('documentsR does not exist!');
    return documentsR;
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
  async finddocumentsRs() {
    const documentsR = await this.documentsRservice.finddocumentsRs();
    if (!documentsR) throw new NotFoundException('documentsR does not exist!');
    return documentsR;
  }
}
