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
import { ability, parRolesDTO } from '../parRoles/dtos/parRoleDto';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { AbilityService } from './ability.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@UseInterceptors(CustomCacheInterceptor)
@Controller('api/ability')
export class abilityController {
  constructor(private AbilityService: AbilityService) {}

  //************************************ ability ******************************************************* */

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addAbility(@Body() ability: ability) {
    const role = await this.AbilityService.addAbility(ability);
    return role;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteAbility(@Param('id') id: string) {
    const Ability = await this.AbilityService.deleteAbility(id);
    if (!Ability) throw new NotFoundException('Ability does not exist!');
    return { message: 'Ability DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async findAbility() {
    const ability = await this.AbilityService.findAbility();
    if (!ability) throw new NotFoundException('Ability does not exist!');
    return ability;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/active')
  async findAvailableAbility() {
    const ability = await this.AbilityService.findAvailableAbility();
    if (!ability) throw new NotFoundException('Ability does not exist!');
    return ability;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async updateAbility(@Param('id') id: string, @Body() ability: ability) {
    const uability = await this.AbilityService.updateAbility(id, ability);
    if (!uability) throw new NotFoundException('Ability does not exist!');
    return uability;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/deleteAll/:subject')
  async deleteAbilityBySubject(@Param('subject') subject: string) {
    const Ability = await this.AbilityService.deleteAbilityBySubject(subject);
    if (!Ability) throw new NotFoundException('Subject does not exist!');
    return { message: 'Ability DELETED ' };
  }
}
