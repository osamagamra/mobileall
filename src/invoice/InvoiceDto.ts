export class paymentDTO {
  description: string;
  date: string;
  qty: string;
  unit: string;
  price: string;
  note: string;
  totalamount: string;
}

export class InvoiceDto {
  receiver: string;
  numFact: string;
  purchaseorder: string;
  dateFact: string;
  condPay: string;
  duedate: string;
  linkedfact: string;
  totalamount: string;
  status: string;
  statussent: string;
  statuspay: string;
  description: string;
  affacturage: boolean;
  factor: boolean;
  defaultFooter: string;
  prestation: string;
  list: paymentDTO[];
  dateofsent: string;
  dateofvalidation: string;
  dateoffactor: string;
}
