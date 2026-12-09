import type { WorkflowDefinition, WorkflowDefinitionNode } from "../../core/workflow-engine/types/workflow.ts";
import type { WorkflowGraph } from "../../features/workflow-builder/types/workflow";

/** Converts the serializable editor graph into the framework-independent engine model. */
export function toWorkflowDefinition(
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
