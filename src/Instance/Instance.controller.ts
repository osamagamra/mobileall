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
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { InstanceService } from './Instance.service';
import { InstanceDto } from './InstanceDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/Instance')
@UseInterceptors(CustomCacheInterceptor)
export class InstanceController {
  constructor(private InstanceService: InstanceService) {}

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
  async addCooptation(@Body() InstanceDto: InstanceDto) {
    const appliaction = await this.InstanceService.addInstance(InstanceDto);
    return appliaction;
  }

  @Get('/')
  async getInstance() {
    const appliaction = await this.InstanceService.findInstance();
    return appliaction;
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
  @Put('/:id')
  async UpdateInstance(
    @Param('id') id: string,
    @Body() InstanceDto: InstanceDto,
  ) {
    const appliaction = await this.InstanceService.UpdateInstance(
      id,
      InstanceDto,
    );
    return appliaction;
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
  @Delete('/:id')
  async DeleteInstance(@Param('id') id: string) {
    const appliaction = await this.InstanceService.DeleteInstance(id);
    return appliaction;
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
  @Post('/title')
  async getInstanceByTitle(@Body() filter: any) {
    const RGBD = await this.InstanceService.findInstanceByTitle(filter);
    if (!RGBD) throw new NotFoundException('parList does not exist!');
    return RGBD;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.InstanceService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
