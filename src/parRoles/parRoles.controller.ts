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
import { ability, parRolesDTO } from './dtos/parRoleDto';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { parRolesService } from './parRoles.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/parroles')
@UseInterceptors(CustomCacheInterceptor)
export class parRolesController {
  constructor(private parRolesService: parRolesService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/')
  async AddRole(@Body() parRolesDTO: parRolesDTO) {
    const role = await this.parRolesService.addParRoles(parRolesDTO);
    return role;
  }

  //@UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  //   Role.CompanyAdmin,
  // )
  @Get('/')
  async getRoles() {
    const role = await this.parRolesService.findRoles();
    return role;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/:name')
  async UpdateRole(
    @Param('name') name: string,
    @Body() parRolesDTO: parRolesDTO,
  ) {
    const role = await this.parRolesService.updateParRoles(name, parRolesDTO);
    if (!role) throw new NotFoundException('Role does not exist!');
    return role;
  }

  //@UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  //   Role.CompanyMember,
  //   Role.CompanyAdmin,
  // )
  @Get('/:name')
  async getRole(@Param('name') name: string) {
    const role = await this.parRolesService.findRole(name);
    if (!role) throw new NotFoundException('Role does not exist!');
    return role;
  }

  @Get('/roleLabel/:name/:roleNameLabel')
  async getRoleNameLabel(
    @Param('name') name: string,
    @Param('roleNameLabel') roleNameLabel: string,
  ) {
    const role = await this.parRolesService.findRoleNameAndRole(
      name,
      roleNameLabel,
    );
    if (!role) throw new NotFoundException('Role does not exist!');
    return role;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Delete('/:id')
  async DeleteRole(@Param('id') id: string) {
    const role = await this.parRolesService.deleteRole(id);
    if (!role) throw new NotFoundException('Role does not exist!');
    return { message: 'ROLE DELETED ' };
  }
}
