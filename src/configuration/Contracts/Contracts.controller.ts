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
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { Contracts } from 'src/configuration/Contracts/dtos/Contracts.DTO';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { ContractsService } from './Contracts.service';

@Controller('api/contract')
@UseInterceptors(CustomCacheInterceptor)
export class ContractsController {
  constructor(private ContractsService: ContractsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async AddContracts(@Body() ContractsDTO: Contracts) {
    const Contracts = await this.ContractsService.saveContracts(ContractsDTO);
    return Contracts;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateContracts(
    @Param('id') id: string,
    @Body() ContractsDTO: Contracts,
  ) {
    const Contracts = await this.ContractsService.updateContracts(
      id,
      ContractsDTO,
    );
    return Contracts;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/')
  async getContracts() {
    const Contracts = await this.ContractsService.findAllContracts();
    return Contracts;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async DeleteContracts(@Param('id') id: string) {
    const Contracts = await this.ContractsService.deleteContracts(id);
    if (!Contracts) throw new NotFoundException('Contracts does not exist!');
    return { message: 'Contracts DELETED ' };
  }
}
