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
import { DashCompResService } from './DashCompRes.service';
import { DashCompResDto } from './DashCompResDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/DashCompRes')
@UseInterceptors(CustomCacheInterceptor)
export class DashCompResController {
  constructor(private DashCompResService: DashCompResService) {}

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
  async addCooptation(@Body() DashCompResDto: DashCompResDto) {
    const appliaction = await this.DashCompResService.addOrUpdateDashCompRes(
      DashCompResDto,
    );
    return appliaction;
  }

  @Get('/')
  async getDashCompRes() {
    const appliaction = await this.DashCompResService.findDashCompRes();
    return appliaction;
  }

  @Post('/filter')
  async findDashCompResByFilter(@Body() filter: any) {
    const appliaction = await this.DashCompResService.findDashCompResByFilter(
      filter,
    );
    return appliaction;
  }
  @Get('/byYear/:year')
  async findDashCompResByYear(@Param('year') year: string) {
    const appliaction = await this.DashCompResService.findDashCompResByYear(
      year,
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
  @Put('/:id')
  async UpdateDashCompRes(
    @Param('id') id: string,
    @Body() DashCompResDto: DashCompResDto,
  ) {
    const appliaction = await this.DashCompResService.UpdateDashCompRes(
      id,
      DashCompResDto,
    );
    return appliaction;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.Member,
  //   Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CandidatMember,
  //   Role.CandidatAdmin,
  // )
  @Delete('/:id')
  async DeleteDashCompRes(@Param('id') id: string) {
    const appliaction = await this.DashCompResService.DeleteDashCompRes(id);
    return appliaction;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.DashCompResService.BackUp(
      fileBuffer.toString(),
    );
    return listUserAdded;
  }
}
