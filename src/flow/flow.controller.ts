// import { Controller } from '@nestjs/common';

// @Controller('flow')
// export class FlowController {}
import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { CreateFlowDTO } from './dtos/flow.dto';

import { FlowService } from './flow.service';
import { UseGuards } from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/flow')
@UseInterceptors(CustomCacheInterceptor)
export class FlowController {
  constructor(private flowService: FlowService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/')
  async addFlow(@Body() CreateFlowDTO: CreateFlowDTO) {
    const flow = await this.flowService.addFlow(CreateFlowDTO);
    return flow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/:id')
  async UpdateFlow(
    @Param('id') id: string,
    @Body() CreateFlowDTO: CreateFlowDTO,
  ) {
    const flow = await this.flowService.updateFlow(id, CreateFlowDTO);
    if (!flow) throw new NotFoundException('Flow does not exixt');
    else return { message: 'success' };
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/:id')
  async deleteFlow(@Param('id') id: string) {
    const flow = await this.flowService.deleteFlow(id);
    if (!flow) throw new NotFoundException('flow does not exist!');
    return { message: 'flow DELETED ' };
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/')
  async findFlows() {
    const flow = await this.flowService.findFlows();
    if (!flow) throw new NotFoundException('flow does not exist!');
    return flow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/:id')
  async findFlowById(@Param('id') id: string) {
    const flow = await this.flowService.findFlowById(id);
    if (!flow) throw new NotFoundException('flow does not exist!');
    return flow;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Get('/company/:companyId')
  async findFlowByCompanyId(@Param('companyId') companyId: string) {
    const flow = await this.flowService.findFlowByCompanyId(companyId);
    if (!flow) throw new NotFoundException('flow does not exist!');

    return flow;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
  )
  @Post('/companyName')
  async getFlowBycompanyName(@Body() filter: any) {
    const searchnavbar = await this.flowService.findFlowByCompanyName(filter);
    if (!searchnavbar) throw new NotFoundException('Flow does not exist!');
    return searchnavbar;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.flowService.BackUp(fileBuffer.toString());
    return listUserAdded;
  }
}
