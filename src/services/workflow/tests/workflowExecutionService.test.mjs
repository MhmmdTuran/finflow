import assert from "node:assert/strict";
import test from "node:test";
import { workflowScheduler } from "../../../core/workflow-engine/scheduler/WorkflowScheduler.ts";
import { useExecutionHistoryStore } from "../../../stores/executionHistory.store.ts";
import { runManualWorkflow, runWorkflowExecution } from "../workflowExecutionService.ts";

const workflow = {
  id: "history-workflow",
  name: "BTC schedule check",
  nodes: [
    {
      id: "manual",
      type: "manualTrigger",
      name: "Manual Trigger",
      description: "",
      configuration: { triggerMode: "manual" },
    },
    {
      id: "price",
      type: "getMarketPrice",
      name: "Get Market Price",
      description: "",
      configuration: { symbol: "BTC-USDT" },
    },
  ],
  edges: [{ id: "manual-price", source: "manual", target: "price", sourceHandle: "output", targetHandle: "input" }],
};

test("manual runs and market API failures are written to execution history", async () => {
  const history = useExecutionHistoryStore.getState().executions;
  const result = await runWorkflowExecution(
    workflow,
    "manual",
    { mode: "test", triggerNodeIds: ["manual"] },
    {
      marketData: {
        getMarketPrice: async () => { throw new Error("BingX is unreachable"); },
        getFundingRate: async () => { throw new Error("BingX is unreachable"); },
      },
    },
  );

  assert.equal(result.status, "failed");
  const record = useExecutionHistoryStore.getState().executions.find(
    (execution) => execution.result.executionId === result.executionId,
  );
  assert.ok(record);
  assert.equal(record.runType, "manual");
  assert.equal(record.result.nodeResults.find((node) => node.nodeId === "price").error.message, "BingX is unreachable");
  useExecutionHistoryStore.setState({ executions: history });
});

test("manual Test refuses to overlap an active scheduled execution", async () => {
  let finishExecution;
  const activeExecution = workflowScheduler.runExclusive(workflow.id, () => new Promise((resolve) => {
    finishExecution = resolve;
  }));

  await assert.rejects(runManualWorkflow(workflow, () => {}), /already running/);
  finishExecution("finished");
  await activeExecution;
});
