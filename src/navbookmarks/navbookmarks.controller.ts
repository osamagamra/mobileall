import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
} from '@nestjs/common';
import { UseGuards, UseInterceptors } from '@nestjs/common/decorators';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';

import { CreateFavoriteDTO, NavobjData } from './dtos/navbookmarks-dto';
import { Favorite } from './navbookmarks.schema';
import { NavBookService } from './navbookmarks.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/favorite')
@UseInterceptors(CustomCacheInterceptor)
export class NavBookMarksController {
  constructor(private NavBookService: NavBookService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/')
  async addFavorite(@Body() CreateFavoriteDTO: CreateFavoriteDTO) {
    const Favorite = await this.NavBookService.addFavorite(CreateFavoriteDTO);
    return Favorite;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/:userId')
  async findFavoritebyUserId(@Param('userId') userId: string) {
    const Favorite = await this.NavBookService.findFavoritebyUserId(userId);
    if (!Favorite) throw new NotFoundException('favorite does not exist!');
    return Favorite;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Delete('/delete/:id')
  async deleteFavorite(@Param('id') id: string) {
    const Favorite = await this.NavBookService.deleteFavorite(id);
    if (!Favorite) throw new NotFoundException('NavBookMarks does not exist!');
    return { message: 'Favorite DELETED ' };
  }

  // @Get('/:id')
  // async findFavoriteById(@Param('id') id: string) {
  //   const Favorite = await this.NavBookService.findFavoriteById(id);
  //   if (!Favorite) throw new NotFoundException('flow does not exist!');
  //   return Favorite;
  // }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Get('/')
  async findFavoriteList() {
    const favorite = await this.NavBookService.findFavoriteList();
    if (!favorite) throw new NotFoundException('favorite does not exist!');
    return favorite;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Post('/:id')
  async addFavoriteByID(
    @Param('id') id: string,
    @Body() NavobjData: NavobjData,
  ) {
    const Favorite = await this.NavBookService.addFavoriteByID(id, NavobjData);
    if (!Favorite) throw new NotFoundException('Favorite does not exixt');
    return Favorite;
  }
}
