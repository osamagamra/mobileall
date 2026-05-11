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
import { comment } from 'src/actualite/dtos/actualiteDTO';
import { postesCommentsService } from './postesCommentsservice';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/postesComments')
@UseInterceptors(CustomCacheInterceptor)
export class postesCommentsController {
  constructor(private postesCommentsService: postesCommentsService) {}

  //************************************ comment ******************************************************* */

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/')
  async addComment(@Body() comment: comment) {
    const role = await this.postesCommentsService.addComment(comment);
    return role;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete('/:id')
  async DeleteComment(@Param('id') id: string) {
    const Comment = await this.postesCommentsService.deleteComment(id);
    if (!Comment) throw new NotFoundException('Comment does not exist!');
    return { message: 'Comment DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/')
  async findComment() {
    const comment = await this.postesCommentsService.findComment();
    if (!comment) throw new NotFoundException('Comment does not exist!');
    return comment;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/:id')
  async updateComment(@Param('id') id: string, @Body() comment: comment) {
    const ucomment = await this.postesCommentsService.updateComment(
      id,
      comment,
    );
    if (!ucomment) throw new NotFoundException('Comment does not exist!');
    return ucomment;
  }
}
