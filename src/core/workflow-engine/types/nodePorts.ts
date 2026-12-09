import type { WorkflowNodeKind } from "./workflow.ts";

export interface WorkflowNodePortContract {
  input: "input" | null;
  outputs: readonly string[];
}

export const workflowNodePorts = {
  manualTrigger: { input: null, outputs: ["output"] },
  scheduleTrigger: { input: null, outputs: ["output"] },
  priceAlertTrigger: { input: null, outputs: ["output"] },
  getMarketPrice: { input: "input", outputs: ["output"] },
  getFundingRate: { input: "input", outputs: ["output"] },
  mathematicalOperation: { input: "input", outputs: ["output"] },
  compareValues: { input: "input", outputs: ["true", "false"] },
  sendNotification: { input: "input", outputs: [] },
} as const satisfies Record<WorkflowNodeKind, WorkflowNodePortContract>;

export function getWorkflowNodePortContract(kind: WorkflowNodeKind) {
  return workflowNodePorts[kind];
}
