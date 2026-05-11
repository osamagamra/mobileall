export class skills {
  skill: string;
  rate: string;
}

export class ApplicationDto {
  user: string;
  cv: string;
  offer: string;
  status: string;
  currentTask: string;
  memberSkills: skills[];
  type: string;
  company: string;
  rejectionReason: string;
  cooptId: string;
  TJM: string;
  trustrate: string;
}
