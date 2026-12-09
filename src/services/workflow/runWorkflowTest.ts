import type { NodeExecutionResult, WorkflowExecutionResult } from "../../core/workflow-engine/types/execution.ts";
import type { WorkflowDefinition } from "../../core/workflow-engine/types/workflow.ts";
import { runManualWorkflow } from "./workflowExecutionService";

export async function runWorkflowTest(workflow: WorkflowDefinition, onNodeResult: (result: NodeExecutionResult) => void): Promise<WorkflowExecutionResult> {
  return runManualWorkflow(workflow, onNodeResult);
}
