export class Details {
  ChevauxFiscaux: string;
  until5K: string;
  between5Kand20K: string;
  plus20K: string;
}

export class CreateBaremeKMDTO {
  title: string;
  status: boolean;
  instanceId: string;
  details: Details[];
}
