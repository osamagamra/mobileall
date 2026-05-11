export class CompanyInvoice {
  client: string;
  intervenant: string;
  invoicefile: string;
  month: string;
  dueDate: string;

  prestationDueDate: string;
  prestation: string;

  etablissement: string;
  structure: string;
  type: string;
  status: string;
  amountTTC: string;
  amountHT: string;
  amountTVA: string;
  rejectReason: string;
  numFact: string;
  IBAN: string;
  nbdays: string;
  allowGenFact: boolean;
  list: any[];
  paymentDate: string;
  totalamountHT: string;
  totalamountTVA: string;
  totalamountTTC: string;
  creactionDate: string;
  paymentDateExpected: string;
}
