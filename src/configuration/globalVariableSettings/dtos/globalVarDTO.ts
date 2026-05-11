export class variableDTO {
  name: string;
  value: string;
}
export class globalVarDTO {
  module: string;
  instanceId: string;
  variables: variableDTO[];
}
