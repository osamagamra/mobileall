export class activityExtendedProps {
  categorie: string;
  activity: string;
  nb: string;
  desc: string;
}
export class activity {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  extendedProps: activityExtendedProps & any;
  id: number;
  display: string;
}
export class craDTO {
  status: string;
  clientSignature: string;
  ipAddressClient: string;
  clientSignatureData: string;
  clientStatus: string;
  description: string;
  descriptionCRA: string;
  requested: boolean;
  userId: string;
  date: string;
  listOfActivity: activity[];
  usedamount: string;
  usedperday: string;
  addreservesupp: string;
  signature: string;
  invoice: string;
  totalTickets: string;
  craFileUrl: string;
  numberOfRelance: number;
}
