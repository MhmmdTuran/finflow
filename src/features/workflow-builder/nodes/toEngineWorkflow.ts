import type { WorkflowDefinition, WorkflowDefinitionNode } from "../../../core/workflow-engine/types/workflow.ts";
import type { WorkflowGraph } from "../types/workflow";

/** Explicit boundary from the editor graph to the React/React Flow independent engine model. */
export function toEngineWorkflow(
  graph: WorkflowGraph,
  workflowId: string,
): WorkflowDefinition {
  return {
    id: workflowId,
    name: graph.name,
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      type: node.type,
      name: node.data.name,
      description: node.data.description,
      configuration: { ...node.data.configuration },
    }) as WorkflowDefinitionNode),
    edges: graph.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle,
      targetHandle: edge.targetHandle,
    })),
  };
}
