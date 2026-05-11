import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CooptEngineSettingsService } from './coopt-engine-settings.service';
import { CooptEngineSettingsDTO } from './dtos/coopt-engine-settings.DTO';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/coopt-engine-settings')
@UseInterceptors(CustomCacheInterceptor)
export class CooptEngineSettingsController {
  constructor(private CooptEngineSettingsService: CooptEngineSettingsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddCooptEngineSettings(
    @Body() CooptEngineSettingsDTO: CooptEngineSettingsDTO,
  ) {
    const settings =
      await this.CooptEngineSettingsService.addCooptEngineSettings(
        CooptEngineSettingsDTO,
      );
    return settings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async getCooptEngineSettings() {
    const CooptEngineSettings =
      await this.CooptEngineSettingsService.findAllCooptEngineSetting();
    return CooptEngineSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/:id')
  async getCooptEngineSettingsById(@Param('id') id: string) {
    const CooptEngineSettings =
      await this.CooptEngineSettingsService.findSettingByUserId(id);
    return CooptEngineSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/valid')
  async getCooptEngineSettingsValid() {
    const CooptEngineSettings =
      await this.CooptEngineSettingsService.findValidSetting();
    return CooptEngineSettings;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdatecooptEngineSettings(
    @Param('id') id: string,
    @Body() CooptEngineSettingsDTO: CooptEngineSettingsDTO,
  ) {
    const cooptEngineSettings =
      await this.CooptEngineSettingsService.updatecooptEngineSettings(
        id,
        CooptEngineSettingsDTO,
      );
    return cooptEngineSettings;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteCooptEngineSetting(@Param('id') id: string) {
    const CooptEngineSetting =
      await this.CooptEngineSettingsService.deleteCooptEngineSetting(id);
    if (!CooptEngineSetting)
      throw new NotFoundException('CooptEngineSetting does not exist!');
    return { message: 'CooptEngineSetting DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');
    const data = fileBuffer.toString();
    const listUserAdded = await this.CooptEngineSettingsService.BackUp(data);
    return listUserAdded;
  }
}
