export class ApplicationflowData {
  taskName: string;
  order: number;
  action: string;
  required: string;
}
export class CreateApplicationFlowDTO {
  companyId: string;
  flow: ApplicationflowData[];
}
