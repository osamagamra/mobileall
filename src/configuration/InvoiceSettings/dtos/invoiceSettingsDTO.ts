export class CurrentCompany {
  name: string;
  addresse: string;
  code_postal: string;
  pays: string;
  ville: string;
  Tel: string;
  mail: string;
  numSIREN: string;
  numTVA: string;
  logo: string;
  RCS: string;
  directeur: string;
  imgSign: string;
}
export class purchaseorderList {
  purchaseorder: string;
  user: string;
}
export class invoiceSettings {
  settingsName: string;
  currentCompany: CurrentCompany;
  defaultFooter: string;
  defaultFooterAffacturage: string;
  defaultMail: string;
  relanceTemplate1: string;
  relanceTemplate2: string;
  relanceTemplate3: string;
  enabled: boolean;
  purchaseorderListConfig: purchaseorderList;
}
