export class message {
  message: string;
  time: string;
  senderId: string;
  file: string;
}

export class chat {
  userId: string;
  unseenMsgs: string;
  chat: message[];
}
export class chatDTO {
  userId: string;
  chats: chat[];
}
