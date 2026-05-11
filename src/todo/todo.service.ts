import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isNil } from 'lodash';
import * as moment from 'moment';
import { Model } from 'mongoose';
import { Todo, TodoDocument } from './todo.schema';
import { tasks, todoDTO } from './dtos/todo.dto';

@Injectable()
export class TodoService {
  constructor(
    @InjectModel('Todo')
    private readonly todoModule: Model<TodoDocument>,
  ) {}

  async addTodo(todoDTO: todoDTO): Promise<any> {
    try {
      const todo = await this.todoModule.findOne({
        userId: todoDTO.userId,
      });

      if (!todo) {
        const newtodo = await this.todoModule.create({ ...todoDTO });
        return newtodo.save();
      } else {
        const newtodo = await this.todoModule.findOneAndUpdate(
          { userId: todoDTO.userId },
          {
            $push: {
              tasks: todoDTO.tasks,
            },
          },
          { new: true },
        );
        return newtodo;
      }
    } catch (err) {
      throw new HttpException(err, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async updatetodo(id: string, task: tasks): Promise<any> {
    const todo = await this.todoModule.findOne({ userId: id });
    if (todo) {
      const newtodo = await this.todoModule.updateOne(
        { _id: todo._id },
        { $set: { 'tasks.$[t]': task } },
        { arrayFilters: [{ 't.id': task.id }] },
      );
      return newtodo;
    } else {
      throw new HttpException('todo Not exist', HttpStatus.NOT_FOUND);
    }
  }

  async findTodoByUserId(userId: string): Promise<any | undefined> {
    const todo = await this.todoModule
      .findOne({
        userId: userId,
      })
      .populate({
        path: 'userId',
        model: 'User',
        select: ['profileData.header', 'profileData.userAbout'],
      });

    if (!todo) {
      throw new HttpException('todo Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return todo;
    }
  }

  async findAlltodo(): Promise<any | undefined> {
    const todo = await this.todoModule.find().populate({
      path: 'userId',
      model: 'User',
      select: ['profileData.header', 'profileData.userAbout'],
    });
    if (!todo) {
      throw new HttpException('No todo is Found ', HttpStatus.NOT_FOUND);
    } else {
      return todo;
    }
  }

  async deletetodo(id: string, taskId: string): Promise<any | undefined> {
    const todolist = await this.todoModule.findOneAndUpdate(
      { userId: id },
      { $pull: { tasks: { id: taskId } } },
      { new: true },
    );

    if (todolist) {
      return todolist;
    } else {
      throw new HttpException('todo not found', HttpStatus.NOT_FOUND);
    }
  }
}
