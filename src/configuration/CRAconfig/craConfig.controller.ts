import { Controller, UploadedFile, UseInterceptors } from '@nestjs/common';
import {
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
} from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CraConfigService } from './craConfig.service';
import { craConfigDTO } from './dtos/craConfigDTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/craconfig')
@UseInterceptors(CustomCacheInterceptor)
export class craConfigController {
  constructor(private craConfigService: CraConfigService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddcraConfig(@Body() craConfigDTO: craConfigDTO) {
    const craConfig = await this.craConfigService.addcraConfig(craConfigDTO);
    return craConfig;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async getcraConfig() {
    const craConfig = await this.craConfigService.findAllCraConfig();
    return craConfig;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdatecraConfig(
    @Param('id') id: string,
    @Body() craConfigDTO: craConfigDTO,
  ) {
    const craConfig = await this.craConfigService.updatecraConfig(
      id,
      craConfigDTO,
    );
    if (!craConfig) throw new NotFoundException('craConfig does not exist!');
    return craConfig;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/:userid')
  async getcraConfigByuserid(@Param('userid') userid: string) {
    const craConfig = await this.craConfigService.findCraConfigByUserId(userid);
    if (!craConfig) throw new NotFoundException('craConfig does not exist!');
    return craConfig;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeletecraConfig(@Param('id') id: string) {
    const craConfig = await this.craConfigService.deleteCraConfig(id);
    if (!craConfig) throw new NotFoundException('craConfig does not exist!');
    return { message: 'craConfig DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const data = fileBuffer.toString();
    const listUserAdded = await this.craConfigService.BackUp(data);
    return listUserAdded;
  }
}
