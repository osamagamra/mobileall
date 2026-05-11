import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CooptEngineService } from './coopt-engine.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { Response } from 'express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/coopt-engine')
@UseInterceptors(CustomCacheInterceptor)
export class CooptEngineController {
  constructor(private CooptEngineService: CooptEngineService) {}

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/user/standby/:userId')
  async StandBy(@Param('userId') userId: string, @Res() res: Response) {
    const CooptEngine = await this.CooptEngineService.StandBy(userId);
    if (CooptEngine) res.status(200).send({ message: 'Noeud SUSPENDED' });
    return CooptEngine;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/user/endStandBy/:userId')
  async EndStandBy(@Param('userId') userId: string, @Res() res: Response) {
    const CooptEngine = await this.CooptEngineService.EndStandBy(userId);
    if (CooptEngine) res.status(200).send({ message: 'Noeud SUSPENDED' });
    return CooptEngine;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/run/endofprocess/:userId')
  async Endofprocess(@Param('userId') userId: string, @Res() res: Response) {
    const CooptEngine = await this.CooptEngineService.endofprocess(userId);
    if (CooptEngine) res.status(200).send({ message: 'process succeed' });
    return CooptEngine;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/delete/:userId')
  async removeNoeudAppliaction(@Param('userId') userId: string) {
    const CooptEngine = await this.CooptEngineService.removeNoeudAppliaction(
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
      await this.CooptEngineService.UpdateParentNoeudAppliaction(
        userId,
        newParentId,
      );
    if (!CooptEngine) throw new NotFoundException('Noeud does not exist!');
    return { message: 'Noeud DELETED ' };
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:userId/:adminId')
  async RemoveNoeud(
    @Param('userId') userId: string,
    @Param('adminId') adminId: string,
  ) {
    const CooptEngine = await this.CooptEngineService.removeNoeud(
      userId,
      adminId,
    );
    if (!CooptEngine) throw new NotFoundException('Noeud does not exist!');
    return { message: 'Noeud DELETED ' };
  }

  //@UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Post('/')
  async AddNoeud(
    @Body()
    body: {
      userId: string;
      parentId: string;
      type: string;
      offerId: string;
    },
  ) {
    const cooptEngine = await this.CooptEngineService.addNoeud(body);
    return cooptEngine;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/')
  async GetTree() {
    const CooptEngine = await this.CooptEngineService.getTree();
    return CooptEngine;
  }
  //@UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/:userId/:type')
  async GetNoeud(
    @Param('userId') userId: string,
    @Param('type') type: 'offer' | 'profile' | 'all',
  ) {
    const CooptEngine = await this.CooptEngineService.getNoeud(userId, type);
    return CooptEngine;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/find/cagnotte/:userId')
  async GetCagnotteByUserid(@Param('userId') userId: string) {
    const CooptEngine = await this.CooptEngineService.getCagnotteByUserId(
      userId,
    );
    return CooptEngine;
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
    const CooptEngine = await this.CooptEngineService.switchNoeud(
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
    const CooptEngine = await this.CooptEngineService.switchNoeudwithParent(
      userId,
      newParentId,
      adminId,
      body.offerId,
      body.type,
    );
    return CooptEngine;
  }
}
