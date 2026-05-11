export class detailsKM {
  cv: string;
  distance: string;
  description: string;
  distanceDay: string;
  days: string;
}

export class CreateNoteFraisDTO {
  userId: string;
  status: string;
  type: string;
  detailsKM: detailsKM[];
  amount: string;
  description: string;
  file: string;
  month: string;
  reqDate: string;
  rejectionReason: string;
  commentaire: string;
  refacturable: boolean;
}
