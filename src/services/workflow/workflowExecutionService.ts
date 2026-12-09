import { executeWorkflow } from "../../core/workflow-engine/engine/executeWorkflow.ts";
import type { NodeExecutionResult, WorkflowExecutionRequest, WorkflowExecutionResult } from "../../core/workflow-engine/types/execution.ts";
import type { WorkflowDefinition } from "../../core/workflow-engine/types/workflow.ts";
import type { MarketDataAdapter } from "../../core/workflow-engine/types/executor.ts";
import { useExecutionHistoryStore } from "../../stores/executionHistory.store.ts";
import { useNotificationStore } from "../../stores/notification.store.ts";
import { workflowScheduler } from "../../core/workflow-engine/scheduler/WorkflowScheduler.ts";
import { workflowExecutionLock } from "./workflowExecutionLock.ts";

function deliverInAppNotifications(
  workflow: WorkflowDefinition,
  result: WorkflowExecutionResult,
) {
  for (const node of result.nodeResults) {
    if (
      node.status !== "success" ||
      node.nodeType !== "sendNotification" ||
      node.output?.eventType !== "notification"
    ) {
      continue;
    }

    useNotificationStore.getState().add({
      workflowId: workflow.id,
      workflowName: workflow.name,
      title: String(node.output.title ?? "Workflow notification"),
      message: String(node.output.message ?? ""),
      createdAt: String(node.output.createdAt ?? result.finishedAt),
    });
  }
}

function recordExecution(
  workflow: WorkflowDefinition,
  runType: "manual" | "scheduled",
  result: WorkflowExecutionResult,
) {
  useExecutionHistoryStore.getState().addExecution({
    workflowId: workflow.id,
    workflowName: workflow.name,
    runType,
    result,
    savedAt: new Date().toISOString(),
  });
}

export async function runWorkflowExecution(
  workflow: WorkflowDefinition,
  runType: "manual" | "scheduled",
  request: WorkflowExecutionRequest,
  options: {
    onNodeResult?: (result: NodeExecutionResult) => void;
    marketData?: MarketDataAdapter;
  } = {},
): Promise<WorkflowExecutionResult> {
  const needsMarketData = workflow.nodes.some((node) =>
    node.type === "getMarketPrice" ||
    node.type === "getFundingRate" ||
    node.type === "priceAlertTrigger",
  );
  const marketData = options.marketData ?? (needsMarketData
    ? (await import("../../core/workflow-engine/executors/marketDataServiceAdapter.ts")).marketDataServiceAdapter
    : undefined);
  const result = await executeWorkflow(workflow, request, {
    marketData,
    onNodeResult: options.onNodeResult,
  });
  deliverInAppNotifications(workflow, result);
  recordExecution(workflow, runType, result);
  return result;
}

export async function runManualWorkflow(
  workflow: WorkflowDefinition,
  onNodeResult?: (result: NodeExecutionResult) => void,
): Promise<WorkflowExecutionResult> {
  const triggerNodeIds = workflow.nodes
    .filter((node) => node.type === "manualTrigger")
    .map((node) => node.id);
  const execution = await workflowScheduler.runExclusive(workflow.id, async () => {
    const locked = await workflowExecutionLock.run(workflow.id, () =>
      runWorkflowExecution(
        workflow,
        "manual",
        { mode: "test", triggerNodeIds },
        { onNodeResult },
      ),
    );
    if (!locked.acquired) {
      throw new Error("This workflow is already running in another tab or this app session.");
    }
    return locked.value;
  });
  if (!execution.started) {
    throw new Error("This workflow is already running in this app session.");
  }
  return execution.value;
}

export async function runScheduledWorkflow(
  workflow: WorkflowDefinition,
  triggerNodeId: string,
): Promise<WorkflowExecutionResult> {
  return runWorkflowExecution(
    workflow,
    "scheduled",
    { mode: "scheduled", triggerNodeIds: [triggerNodeId] },
  );
}
