import { workflowScheduler } from "../../core/workflow-engine/scheduler/WorkflowScheduler.ts";
import { EXECUTION_STORAGE_KEY } from "../storage/executionStorage.ts";
import { WORKFLOW_STORAGE_KEY, type StoredWorkflow } from "../storage/workflowStorage.ts";
import { useExecutionHistoryStore } from "../../stores/executionHistory.store.ts";
import { useWorkflowStore } from "../../stores/workflow.store.ts";
import { workflowExecutionLock } from "./workflowExecutionLock.ts";
import { workflowSchedulerLeadership } from "./workflowSchedulerLeadership.ts";
import { runScheduledWorkflow } from "./workflowExecutionService.ts";
import { toWorkflowDefinition } from "./workflowGraphAdapter.ts";

let runtimeCleanup: (() => void) | undefined;
let isSchedulerLeader = false;
const activeSnapshots = new Map<string, string>();

function workflowSignature(workflow: StoredWorkflow) {
  return `${workflow.updatedAt}:${JSON.stringify(workflow.graph)}`;
}

function synchronizeScheduler() {
  if (!isSchedulerLeader) return;
  const savedWorkflows = useWorkflowStore.getState().workflows;
  const activeWorkflows = new Map(
    savedWorkflows.filter((workflow) => workflow.status === "active").map((workflow) => [workflow.id, workflow]),
  );

  for (const workflowId of workflowScheduler.getActiveWorkflowIds()) {
    const saved = activeWorkflows.get(workflowId);
    const nextSignature = saved ? workflowSignature(saved) : undefined;
    if (!saved || activeSnapshots.get(workflowId) !== nextSignature) {
      workflowScheduler.pause(workflowId);
      activeSnapshots.delete(workflowId);
    }
  }

  const invalidWorkflowIds: string[] = [];
  for (const [workflowId, saved] of activeWorkflows) {
    const signature = workflowSignature(saved);
    if (workflowScheduler.isActive(workflowId) && activeSnapshots.get(workflowId) === signature) continue;

    try {
      const definition = toWorkflowDefinition(saved.graph, saved.id);
      const activation = workflowScheduler.activate(definition, async (scheduledWorkflow, triggerNodeId) => {
        const locked = await workflowExecutionLock.run(scheduledWorkflow.id, () =>
          runScheduledWorkflow(scheduledWorkflow, triggerNodeId),
        );
        return locked.acquired ? locked.value : undefined;
      });
      if (activation.activated) activeSnapshots.set(workflowId, signature);
      else invalidWorkflowIds.push(workflowId);
    } catch {
      invalidWorkflowIds.push(workflowId);
    }
  }

  // A persisted active graph that no longer validates after an app update is paused
  // safely instead of remaining marked active without a running timer.
  for (const workflowId of invalidWorkflowIds) {
    useWorkflowStore.getState().setWorkflowStatus(workflowId, "paused");
  }
}

export function startWorkflowRuntime() {
  if (runtimeCleanup) return () => undefined;

  const unsubscribeWorkflows = useWorkflowStore.subscribe(synchronizeScheduler);
  const onStorage = (event: StorageEvent) => {
    if (event.key === WORKFLOW_STORAGE_KEY) {
      useWorkflowStore.getState().reloadFromStorage();
    }
    if (event.key === EXECUTION_STORAGE_KEY) {
      useExecutionHistoryStore.getState().reloadFromStorage();
    }
  };

  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  const stopLeadership = workflowSchedulerLeadership.start((isLeader) => {
    isSchedulerLeader = isLeader;
    if (isLeader) synchronizeScheduler();
    else {
      workflowScheduler.stopAll();
      activeSnapshots.clear();
    }
  });

  const cleanup = () => {
    unsubscribeWorkflows();
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
    stopLeadership();
    isSchedulerLeader = false;
    workflowScheduler.stopAll();
    activeSnapshots.clear();
    runtimeCleanup = undefined;
  };
  runtimeCleanup = cleanup;
  return cleanup;
}
