export class ListMargeCompany {
  month: string;
  companyName: string;
  Marge: string;
}
export class listOfMargesUsers {
  userId: string;
  userName: string;
  company: string;
  companyName: string;
  Marge: string;
  errormsg: string;
  month: string;
  persontage: string;
}
export class DashDto {
  month: string;
  type: string;
  Total: string;
  TotalMargeBrut: string;
  ListMargeCompany: ListMargeCompany[];
  listOfMargesUsers: listOfMargesUsers[];
}
