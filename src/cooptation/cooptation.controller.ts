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
import { CooptationService } from './cooptation.service';
import { CooptationDto } from './CooptationDto';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/cooptation')
@UseInterceptors(CustomCacheInterceptor)
export class CooptationController {
  constructor(private cooptationService: CooptationService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Post('/')
  async addCooptation(@Body() Cooptation: CooptationDto) {
    const role = await this.cooptationService.addCooptation(Cooptation);
    return role;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Delete('/DELETE')
  async updateCooptationsend() {
    const uCooptation = await this.cooptationService.updateCooptationsend();
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Delete('/:id/:memberId')
  async DeleteCooptation(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    const Cooptation = await this.cooptationService.deleteCooptation(
      id,
      memberId,
    );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return { message: 'Cooptation DELETED ' };
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  // )
  @Get('/:id')
  async findCooptationByUserId(@Param('id') id: string) {
    const Cooptation = await this.cooptationService.findCooptationByUserId(id);
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('mycooptaion/:id')
  async findMyCooptationKPI(@Param('id') id: string) {
    const Cooptation = await this.cooptationService.findMyCooptationKPI(id);
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  // )
  @Get('coopt/:id')
  async findCooptationByCooptedId(@Param('id') id: string) {
    const Cooptation = await this.cooptationService.findCooptationByCooptedId(
      id,
    );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('application/coopt/:id/:status')
  async findCooptationApplicationByCooptedId(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const Cooptation =
      await this.cooptationService.findCooptationApplicationByCooptedId(
        id,
        status,
      );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Get('application/coopt/bytype/:id/:status/:type')
  async findCooptationApplicationByCooptedIdAndType(
    @Param('id') id: string,
    @Param('status') status: string,
    @Param('type') type: string,
  ) {
    const Cooptation =
      await this.cooptationService.findCooptationApplicationByCooptedIdAndType(
        id,
        status,
        type,
      );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatMember,
    Role.CandidatAdmin,
  )
  @Post('application/coopt/:coopId/:offerId/:userId/:memberId/:TJM/:offerPrime')
  async ApplyProcess(
    @Param('coopId') coopId: string,
    @Param('offerId') offerId: string | null,
    @Param('offerPrime') offerPrime: string | null,
    @Param('userId') userId: string,
    @Param('memberId') memberId: string,
    @Param('TJM') TJM: string,
  ) {
    const Cooptation = await this.cooptationService.ApplyProcess(
      coopId,
      offerId,
      offerPrime,
      userId,
      memberId,
      TJM,
    );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/newMember/coopt/:coopId/:memberId/:offerId')
  async updateCooptationNewMember(
    @Param('coopId') coopId: string,
    @Param('memberId') memberId: string,
    @Param('offerId') offerId: string,
  ) {
    const Cooptation = await this.cooptationService.updateCooptationNewMember(
      coopId,
      memberId,
      offerId,
    );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/newMember/coopt/:coopId/:memberId/:offerId/:type')
  async createOrUpdateCooptationNewMemberByType(
    @Param('coopId') coopId: string,
    @Param('memberId') memberId: string,
    @Param('offerId') offerId: string,
    @Param('type') type: string,
  ) {
    const Cooptation =
      await this.cooptationService.createOrUpdateCooptationNewMemberByType(
        coopId,
        memberId,
        offerId,
        type,
      );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  // )
  @Get('/')
  async findCooptation() {
    const Cooptation = await this.cooptationService.findCooptation();
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @Post('/byFilter')
  async findCooptationByFilter(@Body() filter: any) {
    const Cooptation = await this.cooptationService.findCooptationByFilter(
      filter,
    );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  // @UseGuards(JwtAuthGuard)
  // // @Roles(
  // //   Role.Admin,
  // //   Role.SuperAdmin,
  // // Role.Member,Role.Guest,
  // //Role.CompanyPartner,
  // //   Role.CandidatMember,
  // //   Role.CandidatAdmin,
  // // )
  @Get('/coop/:id')
  async findCooptationById(@Param('id') id: string) {
    const Cooptation = await this.cooptationService.findCooptationById(id);
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @Put('/qualificator/:id/:qualificator/:userId')
  async updateCooptationQualificator(
    @Param('id') id: string,
    @Param('qualificator') qualificator: string,
    @Param('userId') userId: string,
  ) {
    const Cooptation =
      await this.cooptationService.updateCooptationQualificator(
        id,
        qualificator,
        userId,
      );
    if (!Cooptation) throw new NotFoundException('Cooptation does not exist!');
    return Cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id')
  async updateCooptation(
    @Param('id') id: string,
    @Body() Cooptation: CooptationDto,
  ) {
    const uCooptation = await this.cooptationService.updateCooptation(
      id,
      Cooptation,
    );
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/addORupdate/apportAmount/:id')
  async updateCooptationapport(
    @Param('id') id: string,
    @Body() body: { apportAmount: string },
  ) {
    const uCooptation = await this.cooptationService.updateCooptationapport(
      id,
      body.apportAmount,
    );
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id/prime/:prime')
  async updateCooptationPrime(
    @Param('id') id: string,
    @Param('prime') prime: string,
  ) {
    const uCooptation = await this.cooptationService.updateCooptationPrime(
      id,
      prime,
    );
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/:id/:task')
  async updateCooptationTask(
    @Param('id') id: string,
    @Param('task') task: string,
  ) {
    const uCooptation = await this.cooptationService.updateCooptationTask(
      id,
      task,
    );
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Put('/status/:id/:status')
  async updateCooptationStatus(
    @Param('id') id: string,
    @Param('status') status: string,
  ) {
    const uCooptation = await this.cooptationService.updateCooptationstatus(
      id,
      status,
    );
    if (!uCooptation) throw new NotFoundException('Cooptation does not exist!');
    return uCooptation;
  }
}
