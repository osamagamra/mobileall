export class Objt {
  month: string;
  total_TTC: string;
  total_HT: string;
  total_TTC_Portage: string;
  total_TTC_Freelance: string;
  total_TTC_CDI: string;
  total_Marge: string;
  total_Marge_Reelle: string;
  total_Marge_Brut: string;
  total_Frais_pro: string;
  total_Reserves: string;
  total_Reserves_DE: string;
}

export class DashCompResDto {
  year: string;
  list: Objt[];
  type: string;
}
