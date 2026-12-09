import type { StoredExecution } from "../../../services/storage/executionStorage.ts";
import type { StoredWorkflow } from "../../../services/storage/workflowStorage.ts";

export interface WorkflowDashboardStats {
  total: number;
  active: number;
  paused: number;
  failed: number;
}

export function calculateWorkflowDashboardStats(
  workflows: Pick<StoredWorkflow, "id" | "status">[],
  executions: Pick<StoredExecution, "workflowId" | "result">[],
): WorkflowDashboardStats {
  const latestStatusByWorkflow = new Map<string, string>();
  for (const execution of executions) {
    if (!latestStatusByWorkflow.has(execution.workflowId)) {
      latestStatusByWorkflow.set(execution.workflowId, execution.result.status);
    }
  }

  return {
    total: workflows.length,
    active: workflows.filter((workflow) => workflow.status === "active").length,
    paused: workflows.filter((workflow) => workflow.status === "paused").length,
    failed: [...latestStatusByWorkflow.values()].filter(
      (status) => status === "failed" || status === "rejected",
    ).length,
  };
}
