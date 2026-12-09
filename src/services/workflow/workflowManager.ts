import { workflowScheduler } from "../../core/workflow-engine/scheduler/WorkflowScheduler.ts";
import type { WorkflowDefinition } from "../../core/workflow-engine/types/workflow.ts";
import type { StoredWorkflow } from "../storage/workflowStorage.ts";
import { useWorkflowStore } from "../../stores/workflow.store.ts";
import { toWorkflowDefinition } from "./workflowGraphAdapter.ts";

export interface WorkflowActionResult {
  success: boolean;
  message: string;
  warnings?: string[];
  persistenceFailed?: boolean;
}

export function saveWorkflow(workflow: StoredWorkflow): WorkflowActionResult {
  const saved = useWorkflowStore.getState().saveWorkflow(workflow);
  return saved
    ? { success: true, message: "Workflow saved on this device." }
    : {
        success: false,
        message: "Workflow could not be saved. Check that browser storage is available and has space.",
      };
}

export function activateWorkflow(workflow: StoredWorkflow): WorkflowActionResult {
  let definition: WorkflowDefinition;
  try {
    definition = toWorkflowDefinition(workflow.graph, workflow.id);
  } catch {
    return { success: false, message: "The workflow graph could not be read." };
  }

  const validation = workflowScheduler.validateActivation(definition);
  if (!validation.activated) {
    return {
      success: false,
      message: validation.message,
      warnings: validation.warnings,
    };
  }

  const saved = useWorkflowStore.getState().saveWorkflow({ ...workflow, status: "active" });
  return saved
    ? { success: true, message: "Workflow activated. Scheduled runs start after the selected interval." }
    : {
        success: false,
        message: "Workflow could not be activated because its active state could not be saved.",
      };
}

export function pauseWorkflow(workflowId: string): WorkflowActionResult {
  workflowScheduler.pause(workflowId);
  const persisted = useWorkflowStore.getState().setWorkflowStatus(workflowId, "paused");
  return {
    success: true,
    message: persisted
      ? "Workflow paused. Any execution already in progress will finish."
      : "Workflow paused for this app session, but the pause could not be saved to browser storage.",
    persistenceFailed: !persisted,
  };
}
