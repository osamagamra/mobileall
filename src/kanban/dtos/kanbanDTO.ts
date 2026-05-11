export class CreateBoardDTO {
  title: string;
  description?: string;
  createdBy: string;
  organisationId?: string;
}

export class ShareBoardDTO {
  emails: string[];
  invitedBy?: string; // internal user id (optional)
}

export class UpdateBoardDTO {
  title?: string;
  description?: string;
}

export class CreateColumnDTO {
  title: string;
  createdBy: string;
  // Optional: if you want to place column at a specific position
  position?: number;
  emailContent?: string;
}

export class UpdateColumnDTO {
  title?: string;
  position?: number;
  emailContent?: string;
}

export class CreateCardDTO {
  title: string;
  description?: string;
  createdBy?: string;
  actorEmail?: string; // guest actor
  // Optional custom field
  email?: string;
}

export class KanbanLabelDTO {
  name: string;
  color: string;
}

export class KanbanChecklistItemDTO {
  text: string;
  checked?: boolean;
}

export class KanbanChecklistDTO {
  // if _id is present: update existing checklist
  _id?: string;
  title: string;
  items: KanbanChecklistItemDTO[];
}

export class UpdateCardDTO {
  title?: string;
  description?: string;
  labels?: KanbanLabelDTO[];
  startDate?: string | null;
  dueDate?: string | null;
  members?: string[];
  email?: string;
  checklists?: KanbanChecklistDTO[];

  // Trello-like
  completed?: boolean;
  assignedEmails?: string[];
  actorEmail?: string; // guest actor
}

export class AddCommentDTO {
  userId?: string;
  actorEmail?: string;
  text: string;
}

export class AddAttachmentsDTO {
  userId?: string;
  // Your upload API returns file names -> we just store them
  filenames: string[];
  originalNames?: string[];
}

export class MoveCardDTO {
  toColumnId: string;
  position: number;
  movedBy?: string;
  actorEmail?: string;

  // Optional: provide these if you want server to add better activity message
  fromColumnTitle?: string;
  toColumnTitle?: string;
}
