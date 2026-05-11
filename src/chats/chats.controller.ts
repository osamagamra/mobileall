import { Controller, UseInterceptors } from '@nestjs/common';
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
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { message } from './dtos/chatsDTO';
import { ChatsService } from './chats.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/chats')
@UseInterceptors(CustomCacheInterceptor)
export class ChatsController {
  constructor(private chatsService: ChatsService) {}

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  // )
  @Post('/:userId')
  async addChat(
    @Param('userId') userId: string,
    @Body() body: { message: message; userId: string },
  ) {
    const Chats = await this.chatsService.addChat(userId, body);
    return Chats;
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  // )
  @Put('/:userId/:targetUser')
  async updateMessage(
    @Param('userId') userId: string,
    @Param('targetUser') targetUser: string,
  ) {
    const Chats = await this.chatsService.updateMessage(userId, targetUser);
    return Chats;
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  // Role.Member,Role.Guest,
  //Role.CompanyPartner,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  // )
  @Get('/:userId')
  async getAllChats(@Param('userId') userId: string) {
    const Chats = await this.chatsService.getAllChats(userId);
    return Chats;
  }
}
