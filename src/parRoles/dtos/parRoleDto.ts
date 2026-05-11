export type ability = {
  action: string;
  subject: string;
  status: boolean;
};

export class parRolesDTO {
  name: string;
  status: boolean;
  extanded: boolean;
  type: string;
  roleNameLabel: string;
  ability: string[];
}
