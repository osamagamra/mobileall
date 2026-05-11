import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CooptTreeService } from './coopt-tree.service';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/coopt-tree')
@UseInterceptors(CustomCacheInterceptor)
export class CooptTreeController {
  constructor(private CooptTreeService: CooptTreeService) {}

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:userId')
  async RemoveNoeud(@Param('userId') userId: string) {
    const CooptTree = await this.CooptTreeService.removeNoeud(userId);
    if (!CooptTree) throw new NotFoundException('Noeud does not exist!');
    return { message: 'Noeud DELETED ' };
  }

  // @UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddNoeud(
    @Body()
    body: {
      userId: string;
      parentId: string;
      type: 'offer' | 'profile' | 'offerProfile';
      offerId: string;
    },
  ) {
    const cooptTree = await this.CooptTreeService.addNoeud(body);
    return cooptTree;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/delete/:userId')
  async removeNoeudAppliaction(@Param('userId') userId: string) {
    const CooptEngine = await this.CooptTreeService.removeNoeudAppliaction(
      userId,
    );
    if (!CooptEngine) throw new NotFoundException('Noeud does not exist!');
    return { message: 'Noeud DELETED ' };
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/update/:userId/:newParentId')
  async UpdateParentNoeudAppliaction(
    @Param('userId') userId: string,
    @Param('newParentId') newParentId: string,
  ) {
    const CooptEngine =
      await this.CooptTreeService.UpdateParentNoeudAppliaction(
        userId,
        newParentId,
      );
    if (!CooptEngine) throw new NotFoundException('Noeud does not exist!');
    return { message: 'Noeud DELETED ' };
  }

  // @UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/:type/:userId')
  async GetTree(
    @Param('type')
    type: 'offer' | 'profile',
    @Param('userId') userId: string,
  ) {
    const CooptTree = await this.CooptTreeService.getTree(type, userId);
    return CooptTree;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/switchNoeud/:userId/:newParentId/:adminId')
  async switchNoeud(
    @Param('userId') userId: string,
    @Param('newParentId') newParentId: string,
    @Param('adminId') adminId: string,
    @Body()
    body: {
      type: 'offer' | 'profile' | 'offerProfile' | 'portage';
      offerId: string;
    },
  ) {
    const CooptEngine = await this.CooptTreeService.switchNoeud(
      userId,
      newParentId,
      adminId,
      body.offerId,
      body.type,
    );
    return CooptEngine;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/switchNoeud/:userId/:newParentId/:adminId/withParent')
  async switchNoeudwithParent(
    @Param('userId') userId: string,
    @Param('newParentId') newParentId: string,
    @Param('adminId') adminId: string,
    @Body()
    body: {
      type: 'offer' | 'profile' | 'offerProfile' | 'portage';
      offerId: string;
    },
  ) {
    const CooptEngine = await this.CooptTreeService.switchNoeudwithParent(
      userId,
      newParentId,
      adminId,
      body.offerId,
      body.type,
    );
    return CooptEngine;
  }
}
