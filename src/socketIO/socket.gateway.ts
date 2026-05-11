import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger, OnModuleInit } from '@nestjs/common';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  Message,
  KanbanBoardRoomPayload,
} from './socket.interface';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket'],
})
export class SocketGateway
  implements OnModuleInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server<ClientToServerEvents, ServerToClientEvents> =
    new Server<ClientToServerEvents, ServerToClientEvents>();

  private logger = new Logger('SocketGateway');
  private connectedClients = new Set<string>();

  onModuleInit() {
    Socket.setMaxListeners(100);
    this.logger.log('Socket Gateway initialized');
  }

  handleConnection(client: Socket<ClientToServerEvents, ServerToClientEvents>) {
    this.connectedClients.add(client.id);
    this.logger.log(
      `Client connected: ${client.id} (Total: ${this.connectedClients.size})`,
    );
  }

  handleDisconnect(client: Socket<ClientToServerEvents, ServerToClientEvents>) {
    this.connectedClients.delete(client.id);
    this.logger.log(
      `Client disconnected: ${client.id} (Total: ${this.connectedClients.size})`,
    );
  }

  // -------------------- Generic broadcaster (existing) --------------------
  sendFromServerToClient(
    data: any,
    topic: 'chat' | 'notif' | 'refetech' | 'isOnline',
  ) {
    try {
      const payload = {
        ...data,
        timestamp: new Date().toISOString(),
      };

      this.logger.debug(`Broadcasting ${topic} to all clients`);
      this.server.emit(topic, payload);
    } catch (error) {
      this.logger.error(`Error broadcasting ${topic}:`, error as any);
    }
  }

  // -------------------- Kanban helpers --------------------
  private boardRoom(boardId: string) {
    return `kanban-board-${boardId}`;
  }

  /** Emit a kanban event ONLY to users who joined the board room */
  emitToBoard(boardId: string, event: keyof ServerToClientEvents, payload: any) {
    try {
      this.server.to(this.boardRoom(boardId)).emit(event, payload);
    } catch (error) {
      this.logger.error(
        `Error emitting ${String(event)} to board ${boardId}:`,
        error as any,
      );
    }
  }

  @SubscribeMessage('kanban:joinBoard')
  handleJoinBoard(
    @MessageBody() payload: KanbanBoardRoomPayload,
    @ConnectedSocket() client: Socket<ClientToServerEvents, ServerToClientEvents>,
  ) {
    if (!payload?.boardId) return;
    client.join(this.boardRoom(payload.boardId));
    this.logger.debug(
      `Client ${client.id} joined ${this.boardRoom(payload.boardId)}`,
    );
    return { ok: true };
  }

  @SubscribeMessage('kanban:leaveBoard')
  handleLeaveBoard(
    @MessageBody() payload: KanbanBoardRoomPayload,
    @ConnectedSocket() client: Socket<ClientToServerEvents, ServerToClientEvents>,
  ) {
    if (!payload?.boardId) return;
    client.leave(this.boardRoom(payload.boardId));
    this.logger.debug(
      `Client ${client.id} left ${this.boardRoom(payload.boardId)}`,
    );
    return { ok: true };
  }

  // -------------------- Existing events --------------------
  @SubscribeMessage('chat')
  async handleEvent(
    @MessageBody() payload: Message,
    @ConnectedSocket() client: Socket<ClientToServerEvents, ServerToClientEvents>,
  ): Promise<Message> {
    this.logger.log(`Chat message from ${client.id}`);
    this.server.emit('chat', payload);
    return payload;
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket<ClientToServerEvents, ServerToClientEvents>): void {
    client.emit('pong');
  }

  @SubscribeMessage('user_offline')
  handleUserOffline(
    @MessageBody() data: { userId: string },
    @ConnectedSocket() client: Socket<ClientToServerEvents, ServerToClientEvents>,
  ): void {
    this.logger.log(`User ${data.userId} going offline`);
    this.sendFromServerToClient(data, 'isOnline');
  }

  getConnectionStats() {
    return {
      connectedClients: this.connectedClients.size,
      totalSockets: this.server.sockets.sockets.size,
    };
  }
}
