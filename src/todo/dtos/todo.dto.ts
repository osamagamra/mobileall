export class tasks {
  id: string;
  title: string;
  dueDate: string;
  description: string;
  assignee: {
    fullName: string;
    avatar: string;
  };
  tags: string[];
  isCompleted: boolean;
  isDeleted: boolean;
  isImportant: boolean;
}

export class todoDTO {
  userId: string;
  tasks: tasks[];
}
