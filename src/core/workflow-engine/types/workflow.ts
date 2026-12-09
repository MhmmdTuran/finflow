export const workflowNodeKinds = [
  "manualTrigger",
  "scheduleTrigger",
  "priceAlertTrigger",
  "getMarketPrice",
  "getFundingRate",
  "mathematicalOperation",
  "compareValues",
  "sendNotification",
] as const;

export type WorkflowNodeKind = (typeof workflowNodeKinds)[number];

export interface WorkflowNodeConfigByKind {
  manualTrigger: {
    triggerMode: "manual";
  };
  scheduleTrigger: {
    intervalMinutes: number;
    timeZone: string;
  };
  priceAlertTrigger: {
    symbol: string;
    comparator: "above" | "below";
    threshold: number;
  };
  getMarketPrice: {
    symbol: string;
  };
  getFundingRate: {
    symbol: string;
  };
  mathematicalOperation: {
    leftOperand: string;
    operator: "add" | "subtract" | "multiply" | "divide";
    rightOperand: string;
  };
  compareValues: {
    leftOperand: string;
    operator:
      | "greaterThan"
      | "greaterThanOrEqual"
      | "lessThan"
      | "lessThanOrEqual"
      | "equal";
    rightOperand: string;
  };
  sendNotification: {
    title: string;
    message: string;
  };
}

export type WorkflowNodeConfiguration = {
  [Kind in WorkflowNodeKind]: {
    kind: Kind;
    configuration: WorkflowNodeConfigByKind[Kind];
  };
}[WorkflowNodeKind];

export type WorkflowDefinitionNode = {
  [Kind in WorkflowNodeKind]: {
    id: string;
    type: Kind;
    name: string;
    description: string;
    configuration: WorkflowNodeConfigByKind[Kind];
  };
}[WorkflowNodeKind];

export interface WorkflowDefinitionEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  nodes: WorkflowDefinitionNode[];
  edges: WorkflowDefinitionEdge[];
}

export type WorkflowNodeOutput = Record<string, unknown>;

export function isWorkflowNodeKind(value: unknown): value is WorkflowNodeKind {
  return (
    typeof value === "string" &&
    workflowNodeKinds.some((nodeKind) => nodeKind === value)
  );
}
