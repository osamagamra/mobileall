export interface User {
  userId: string;
  userName: string;
}

export interface Message {
  user: User;
  timeSent: string;
  message: string;
}

// ---- Kanban payloads (kept loose to avoid blocking compilation while you iterate) ----
export type KanbanBoardRoomPayload = { boardId: string };

// Interface for when server emits events to clients.
export interface ServerToClientEvents {
  // Existing
  chat: (e: Message) => void;
  notif: (data: any) => void;
  refetech: (type: any) => void;
  isOnline: (data: any) => void;
  pong: () => void;

  // Kanban realtime
  'kanban:columnCreated': (payload: any) => void;
  'kanban:columnUpdated': (payload: any) => void;
  'kanban:columnDeleted': (payload: any) => void;
  'kanban:cardCreated': (payload: any) => void;
  'kanban:cardUpdated': (payload: any) => void;
  'kanban:cardDeleted': (payload: any) => void;
  'kanban:cardMoved': (payload: any) => void;
}

// Interface for when clients emit events to the server.
export interface ClientToServerEvents {
  chat: (e: Message) => void;
  ping: () => void;
  user_offline: (data: { userId: string }) => void;

  // Kanban rooms
  'kanban:joinBoard': (payload: KanbanBoardRoomPayload) => void;
  'kanban:leaveBoard': (payload: KanbanBoardRoomPayload) => void;
}
