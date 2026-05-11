export class emailCompany {
  email: string;
  name: string;
  role: string;
  telephone: string;
}

export class HNO {
  lundi_Vendredi_jour: string;
  lundi_Vendredi_Nuit: string;
  samedi_jour: string;
  samedi_nuit: string;
  dimanche_jour: string;
  dimanche_nuit: string;
  jour_ferie: string;
  weekend_ferie: string;
}
export class Astreintes {
  lundi_Vendredi_jour_Astreintes: string;
  lundi_Vendredi_Nuit_Astreintes: string;
  samedi_jour_Astreintes: string;
  samedi_nuit_Astreintes: string;
  dimanche_jour_Astreintes: string;
  dimanche_nuit_Astreintes: string;
  jour_ferie_Astreintes: string;
  weekend_ferie_Astreintes: string;
}
export class CreateCompanyDTO {
  name: string;
  branding: string;
  field: string;
  userId: string[];

  pays: string;
  ville: string;
  code_postal: string;
  address: string;
  SIRET: string;
  contactADV: string;

  nbemployees: number;
  about: string;
  logo: string;
  signOrTamp: string;
  email: string;
  password: string;
  contact: string;
  location: string;
  website: string;
  emailList: emailCompany[];
  rcs: string;
  numTVA: string;
  numSIREN: string;
  tva: string;
  condPay: string;
  OfferType: string;
  companyType: string;
  coefTJM: string;
  affacturage: boolean;
  consultantName: boolean;
  caseTicketTJMPercentage: string;
  sendInvType: string;
  responsableFActuration: string;
  caseHNO: HNO;
  caseAstreintes: Astreintes;
  typeHNO: 'forfait' | 'pourcentage';
  typeAstreintes: 'forfait' | 'pourcentage';
  caseOption: 'HNO' | 'Ticket' | 'Astreintes' | 'NONE';
  typeDHHNO: 'D' | 'H';
  typeDHAstreintes: 'D' | 'H';
}
