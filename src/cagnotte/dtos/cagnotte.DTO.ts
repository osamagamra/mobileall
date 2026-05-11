import { IsString } from 'class-validator';

export class Cagnotte {
  user: string;
  prime: string;
  typeAllowed: string;
  craStatus: string;
  workedDays: number;
  gain: number;
  totalGainAmount: number;
  TJM: string;
  status: string;
  month: string;
  oneShotCheck: boolean;
  isManual: boolean;
}
export class Prime {
  @IsString()
  prime: string;

  @IsString()
  primeDescription: string;
}

export class CagnotteDTO {
  list: Cagnotte[];
  totalThisMonth: string;
  remaining: string;
  extracted: string;
  primeList: Prime[];
  paymentStatus: string;
  userId: string;
  month: string;
}
