import type { Edge, Node } from "@xyflow/react";
import type { WorkflowNodeData } from "../types/workflow";

export type WorkflowFlowNode = Node<WorkflowNodeData, "workflowNode">;
export type WorkflowFlowEdge = Edge<{ branchLabel?: string }>;
