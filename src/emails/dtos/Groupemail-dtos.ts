export type emails = {
  value: string;
  label: string;
};

export type groupList = {
  name: string;
  emails: emails[];
  emailNotMembers: string[];
};

export class GroupemailDTO {
  userId: string;
  groupList: groupList[];
  instanceId: string;
}
