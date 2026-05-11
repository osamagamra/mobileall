import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SocketModule } from 'src/socketIO/socket.module';
import { KanbanController } from './kanban.controller';
import { KanbanService } from './kanban.service';
import {
  KanbanBoardSchema,
  KanbanCardSchema,
  KanbanColumnSchema,
} from './kanban.schema';

@Module({
  imports: [
    SocketModule,
    MongooseModule.forFeature([
      { name: 'KanbanBoard', schema: KanbanBoardSchema },
      { name: 'KanbanColumn', schema: KanbanColumnSchema },
      { name: 'KanbanCard', schema: KanbanCardSchema },
    ]),
  ],
  controllers: [KanbanController],
  providers: [KanbanService],
  exports: [KanbanService],
})
export class KanbanModule {}
