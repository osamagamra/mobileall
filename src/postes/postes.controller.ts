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
import { postesDTO, comment } from './dtos/postesDTO';
import { postesService } from './postes.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/postes')
@UseInterceptors(CustomCacheInterceptor)
export class postesController {
  constructor(private postesService: postesService) {}

  // @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/')
  async Addpostes(@Body() postesDTO: postesDTO) {
    const postes = await this.postesService.addpostess(postesDTO);
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/comment/:id')
  async AddComment(@Param('id') id: string, @Body() comment: comment) {
    const postes = await this.postesService.addComment(id, comment);
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/comment/reply/:idcom')
  async ReplyComment(@Param('idcom') idcom: string, @Body() comment: comment) {
    const postes = await this.postesService.replyComment(idcom, comment);
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete('/comment/:idact/:idcom')
  async DeleteComment(
    @Param('idact') idact: string,
    @Param('idcom') idcom: string,
  ) {
    const postes = await this.postesService.deleteComment(idact, idcom);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/')
  async getpostes() {
    const postes = await this.postesService.findAllpostes();
    return postes;
  }

  @Get('/valid')
  async getpostesValid() {
    const postes = await this.postesService.findAllpostesValid();
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/:id')
  async Updatepostes(@Param('id') id: string, @Body() postesDTO: postesDTO) {
    const postes = await this.postesService.updatepostess(id, postesDTO);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/favorite/:id')
  async UpdateFavorite(
    @Param('id') id: string,
    @Body() body: { favorite: string[] },
  ) {
    const postes = await this.postesService.updateFavorite(id, body.favorite);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return { message: 'success' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/title/:title')
  async getpostesByTitle(@Param('title') title: string) {
    const postes = await this.postesService.findpostes(title);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return postes;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/:id')
  async getpostesById(@Param('id') id: string) {
    const postes = await this.postesService.findpostesById(id);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return postes;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete('/:id')
  async Deletepostes(@Param('id') id: string) {
    const postes = await this.postesService.deletepostes(id);
    if (!postes) throw new NotFoundException('postes does not exist!');
    return { message: 'postes DELETED ' };
  }
}
