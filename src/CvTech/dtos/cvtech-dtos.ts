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
export class CreateCvtechDTO {
  first_name: string;
  profile_image: string;
  last_name: string;
  email: string;
  phone: string;
  summary: string;
  TJM: string;
  experiences: Experiences[];
  educations: Educations[];
  skills: string[];
  languages: any[];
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
  qualificateur: string;
  qualification: string;
}
/* old DTO
firstname: string;
lastname: string;
phone: string;
media: string[];
email: string;
skills: string;
profile: string;
experience: string;
education: string;
languages: string;
certificates: string;
status: string;
categorie: string;
post: string;
cvname: string;
rate: string;*/
