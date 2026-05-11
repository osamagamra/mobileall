export class OBJ {
  value: string;
  exportable: boolean;
}

export class variableDePaieConfigDto {
  user: string;
  date: string;

  fraisGestion: OBJ;
  tauxCharge: OBJ;
  indemniteRepas: OBJ;
  grandDeplacement: OBJ;

  wawashi: OBJ;
  passNavigo: OBJ;
  mutuelle: OBJ;
  salairefixe: OBJ;
  indemniteteletravail: OBJ;
}
