export type userability = {
  action: string;
  subject: string;
};

export type views = {
  user: string;
  date: string;
};

export class skills {
  skill: string;
  rate: string;
}

export type userHeader = {
  avatar: string;
  username: string;
  designation: string;
  coverImg: string;
  contact: string;
};

export type userAbout = {
  about: string;
  joined: string;
  lives: string;

  code_postale: string;
  ville: string;
  pays: string;

  website: string;
  email: string;
};

export type userprofileData = {
  header: userHeader;
  userAbout: userAbout;
  cvfile: string;
  landingurl: string;
  role: string;
  roleLabel: string;
  endOffer: string;
  restricted: boolean;
  TJM: string;
};

export class CreateUserDTO {
  profileData: userprofileData;
  password: string;
  ability: userability[];
  linkedUsers: string[];
  skills: string[];
  memberSkills: skills[];

  postes: string[];
  secteurs: string[];
  mobilites: string[];
  mainSkills: string[];

  qualificatorId: string;
  status: string;
  useTJM: boolean;
  client: string;
  offer: string;
  type: string;
  admin: string;
  availability: string;
  company: string;
  firstLogin: boolean;
  changePass: boolean;
  isOnline: boolean;
  isOnlineTime: string;
  jobType: string;
  jobStatus: string;
  purchasingTJM: string;
  previousCRA: boolean;
  factTJM: string;
  dateOfEnd: string;
  dateOfStart: string;
  structure: string;
  useHrFlow: boolean;
  score: string;
  details: any;
  factType: string;
  genre: string;
  dateOfbirth: string;
  instanceId: string;
  showAdvantages: boolean;
  finalClient: string;
  operationnelContact: string;
  nameOperationnelContact: string;
}

export class UpdateShowAdvantagesItemDto {
  userId: string;
  showAdvantages: boolean;
}
