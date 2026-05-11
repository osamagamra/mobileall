export class Experiences {
  title: string;
  company: string;
  date_start: string;
  date_end: string;
  description: string;
  location: string;
  equipe: string;
  skills: string[];
  tasks: string;
}
export class Educations {
  title: string;
  description: string;
  location: string;
  date_start: string;
  date_end: string;
  school: string;
}

export class CreateMyCvtechDTO {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  summary: string;
  experiences: Experiences[];
  educations: Educations[];
  skills: string[];
  languages: string[];
  certifications: string[];
  tasks: string[];
  courses: string[];
  status: string;
  experiences_duration: string;
  cvname: string;
  type: string;
  rate: string;
  post: string;
  categorie: string;
  userId: string;
  compMetier: string;
  skillsHaTag: string[];
}
