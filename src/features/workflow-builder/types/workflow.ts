import type {
  WorkflowNodeConfigByKind,
  WorkflowNodeKind,
} from "../../../core/workflow-engine/types/workflow.ts";

export type { WorkflowNodeConfigByKind, WorkflowNodeKind };

export type WorkflowNodeCategory =
  | "Triggers"
  | "Market Data"
  | "Calculations"
  | "Conditions"
  | "Outputs";

export interface WorkflowPoint {
  x: number;
  y: number;
}

export type WorkflowNodeData = {
  [Kind in WorkflowNodeKind]: {
    kind: Kind;
    name: string;
    description: string;
    configuration: WorkflowNodeConfigByKind[Kind];
  };
}[WorkflowNodeKind];

export type WorkflowGraphNode = {
  [Kind in WorkflowNodeKind]: {
    id: string;
    type: Kind;
    position: WorkflowPoint;
    data: WorkflowNodeData & { kind: Kind };
  };
}[WorkflowNodeKind];

export interface WorkflowGraphEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

/**
 * Editor-facing graph shape. It deliberately contains no React Flow runtime objects;
 * an explicit mapper converts it into the Workflow Engine's own model.
 */
export interface WorkflowGraph {
  name: string;
  nodes: WorkflowGraphNode[];
  edges: WorkflowGraphEdge[];
}
