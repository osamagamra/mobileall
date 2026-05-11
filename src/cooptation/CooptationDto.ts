export class cv {
  trustrate: string;
  currentMemberScore: string;
  name: string;
}
export class skills {
  skill: string;
  rate: string;
}

export class CooptationDto {
  member: string;
  candidat: string;
  offer: string;
  date: string;
  cvs: cv[];
  type: string;
  trustrate: string;
  status: string;
  currentMemberScore: string;
  cvtech: string;
  currentTask: string;
  description: string;
  candidatEmail: string;
  primeProfile: string;
  primeOffer: string;
  submitedSkills: skills[];
  memberSkills: skills[];
}
