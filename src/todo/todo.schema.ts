import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { tasks } from './dtos/todo.dto';

export type TodoDocument = Todo & Document;

@Schema()
export class Todo {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;

  @Prop()
  tasks: tasks[];
}

export const TodoSchema = SchemaFactory.createForClass(Todo);
