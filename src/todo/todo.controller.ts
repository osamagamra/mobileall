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
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { tasks, todoDTO } from './dtos/todo.dto';

import { TodoService } from './todo.service';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/todo')
@UseInterceptors(CustomCacheInterceptor)
export class TodoController {
  constructor(private TodoService: TodoService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Post('/')
  async Addtodo(@Body() todoDTO: todoDTO) {
    const todo = await this.TodoService.addTodo(todoDTO);
    return todo;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Get('/')
  async gettodo() {
    const todo = await this.TodoService.findAlltodo();
    return todo;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Put('/:id')
  async updatetodo(@Param('id') id: string, @Body() tasks: tasks) {
    const todo = await this.TodoService.updatetodo(id, tasks);
    if (!todo) throw new NotFoundException('todo does not exist!');
    return todo;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Get('/:userId')
  async getTodoByUserId(@Param('userId') userId: string) {
    const todo = await this.TodoService.findTodoByUserId(userId);
    if (!todo) throw new NotFoundException('todo does not exist!');
    return todo;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
  )
  @Delete('/:id/:taskId')
  async DeleteTodo(@Param('id') id: string, @Param('taskId') taskId: string) {
    const todo = await this.TodoService.deletetodo(id, taskId);
    if (!todo) throw new NotFoundException('todo does not exist!');
    return { message: 'todo DELETED ' };
  }
}
