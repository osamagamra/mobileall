import {
  Controller,
  Get,
  Post,
  Body,
  Query,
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
import { SearchnavbarDTO, SearchObj } from './dtos/searchnavbar.dtos';

import { SearchNavBarService } from './searchbar.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/searchbar')
@UseInterceptors(CustomCacheInterceptor)
export class searchbarController {
  constructor(private searchNavBarService: SearchNavBarService) {}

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
  @Post('/addsearchbar')
  async addSearchNavBar(@Body() searchnavbarDTO: SearchnavbarDTO) {
    const SearchNavBar = await this.searchNavBarService.addSearchNavBar(
      searchnavbarDTO,
    );
    return SearchNavBar;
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
  @Get('/')
  async findsearchNav() {
    const SearchNavBar = await this.searchNavBarService.findsearchNav();
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exist!');
    return SearchNavBar;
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
  async DeleteSearchNavBar(@Param('id') id: string) {
    const SearchNavBar = await this.searchNavBarService.deletesearchnavbar(id);
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exist!');
    return { message: 'SearchNavBar DELETED ' };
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
  @Put('/UpDateSearchNavBarByTitle/:id/:title')
  async UpdateSearchNavBarByTitle(
    @Param('id') id: string,
    @Param('title') title: string,
    @Body() searchObj: SearchObj,
  ) {
    const SearchNavBar =
      await this.searchNavBarService.updatesearchnavbarByTitle(
        id,
        title,
        searchObj,
      );
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exixt');
    return SearchNavBar;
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
  @Delete('/deletebyTitle/:id/:title')
  async DeleteSearchNavBarByTitle(
    @Param('id') id: string,
    @Param('title') title: string,
  ) {
    const SearchNavBar =
      await this.searchNavBarService.deletesearchnavbarByTitle(id, title);
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exist!');
    return { message: 'SearchNavBar DELETED ' };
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
  @Post('/addsearchbarOBJ/:id')
  async addDataObj(@Param('id') id: string, @Body() searchObj: SearchObj) {
    const SearchNavBar = await this.searchNavBarService.addDataObj(
      id,
      searchObj,
    );
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exixt');
    return SearchNavBar;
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
  @Get('/getfilterbypages')
  async findsearchNavByPages() {
    const SearchNavBar =
      await this.searchNavBarService.findSearchNavfilterpages();
    if (!SearchNavBar)
      throw new NotFoundException('SearchNavBar does not exist!');
    return SearchNavBar;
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
  @Post('/title')
  async getNavByTitle(@Body() filter: any) {
    const SearchNavBar = await this.searchNavBarService.findNavByTitleAndGroup(
      filter,
    );
    if (!SearchNavBar) throw new NotFoundException('parList does not exist!');
    return SearchNavBar;
  }
}
