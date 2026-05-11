import { ApplicationflowData } from 'src/applicationFlow/dtos/Applicationflow.dto';

export class CreateApplicationUserflowDTO {
  companyId: string;
  userId: string;
  offerId: string;
  memberId: string;
  applicationId: string;
  ApplicationuserFlow: flow[];
}
export type flow = ApplicationflowData & {
  status: string;
  statusDate: string;
};
