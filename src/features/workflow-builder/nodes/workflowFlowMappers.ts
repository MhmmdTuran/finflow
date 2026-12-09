import type { WorkflowFlowEdge, WorkflowFlowNode } from "./workflowFlowTypes";
import type {
  WorkflowGraph,
  WorkflowGraphEdge,
  WorkflowGraphNode,
} from "../types/workflow";

export function toWorkflowGraph(
  name: string,
  nodes: WorkflowFlowNode[],
  edges: WorkflowFlowEdge[],
): WorkflowGraph {
  const graphNodes: WorkflowGraphNode[] = nodes.map((node) => ({
    id: node.id,
    type: node.data.kind,
    position: { x: node.position.x, y: node.position.y },
    data: { ...node.data },
  }) as WorkflowGraphNode);

  const graphEdges: WorkflowGraphEdge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,
  }));

  return { name, nodes: graphNodes, edges: graphEdges };
}
