import type {
  WorkflowDefinitionNode,
  WorkflowNodeKind,
  WorkflowNodeOutput,
} from "./workflow.ts";

export type WorkflowExecutionMode = "test" | "scheduled";
export type WorkflowExecutionStatus = "success" | "failed" | "rejected";
export type NodeExecutionStatus = "running" | "success" | "failed" | "skipped";
export type ValidationSeverity = "error" | "warning";

export interface WorkflowValidationIssue {
  code: string;
  message: string;
  severity: ValidationSeverity;
  nodeId?: string;
  edgeId?: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  errors: WorkflowValidationIssue[];
  warnings: WorkflowValidationIssue[];
}

export interface ExecutionError {
  code: string;
  message: string;
  details?: string;
}

export interface UpstreamNodeValue {
  nodeId: string;
  output: WorkflowNodeOutput;
  sourceHandle: string;
}

export interface NodeExecutionInput {
  trigger?: {
    nodeId: string;
    type: WorkflowNodeKind;
  };
  upstream: UpstreamNodeValue[];
}

export interface NodeExecutionResult {
  nodeId: string;
  nodeName: string;
  nodeType: WorkflowNodeKind;
  status: NodeExecutionStatus;
  input: NodeExecutionInput;
  output?: WorkflowNodeOutput;
  startedAt: string;
  finishedAt: string;
  duration: number;
  error?: ExecutionError;
  skipReason?: string;
  selectedBranch?: "true" | "false";
}

export interface WorkflowExecutionResult {
  workflowId: string;
  executionId: string;
  mode: WorkflowExecutionMode;
  status: WorkflowExecutionStatus;
  startedAt: string;
  finishedAt: string;
  duration: number;
  nodeResults: NodeExecutionResult[];
  validation: WorkflowValidationResult;
}

export interface WorkflowExecutionRequest {
  mode: WorkflowExecutionMode;
  /** Omit in test mode to simulate every trigger. Scheduled runs select one schedule trigger. */
  triggerNodeIds?: string[];
}

export type AnyWorkflowDefinitionNode = WorkflowDefinitionNode;
