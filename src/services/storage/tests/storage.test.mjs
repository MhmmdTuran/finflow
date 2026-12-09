import assert from "node:assert/strict";
import test from "node:test";
import {
  createWorkflowStorage,
  WORKFLOW_STORAGE_KEY,
} from "../workflowStorage.ts";
import {
  createExecutionStorage,
  EXECUTION_STORAGE_KEY,
  MAX_STORED_EXECUTIONS,
} from "../executionStorage.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("workflow storage preserves saved graph, status, and schedule configuration", () => {
  const storage = createMemoryStorage();
  const service = createWorkflowStorage(storage);
  const workflows = [{
    id: "workflow-1",
    name: "BTC monitor",
    description: "Check the BTC market every minute.",
    graph: {
      name: "BTC monitor",
      description: "Check the BTC market every minute.",
      nodes: [{
        id: "schedule-1",
        type: "scheduleTrigger",
        position: { x: 10, y: 20 },
        data: { kind: "scheduleTrigger", name: "Every minute", description: "", configuration: { intervalMinutes: 1, timeZone: "UTC" } },
      }],
      edges: [],
    },
    status: "active",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }];

  assert.equal(service.save(workflows), true);
  assert.deepEqual(service.load(), workflows);
  assert.equal(JSON.parse(storage.getItem(WORKFLOW_STORAGE_KEY)).version, 1);
});

test("workflow storage ignores malformed and unsupported versions safely", () => {
  const storage = createMemoryStorage();
  const service = createWorkflowStorage(storage);

  storage.setItem(WORKFLOW_STORAGE_KEY, "not-json");
  assert.deepEqual(service.load(), []);
  storage.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify({ version: 99, workflows: [] }));
  assert.deepEqual(service.load(), []);
  storage.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify({ version: 1, workflows: [{ id: "bad" }] }));
  assert.deepEqual(service.load(), []);
});

test("execution storage keeps real node details and bounds retained history", () => {
  const storage = createMemoryStorage();
  const service = createExecutionStorage(storage);
  const result = {
    workflowId: "workflow-1",
    executionId: "execution-1",
    mode: "scheduled",
    status: "failed",
    startedAt: "2026-01-01T00:00:00.000Z",
    finishedAt: "2026-01-01T00:00:01.000Z",
    duration: 1000,
    nodeResults: [{
      nodeId: "price-1",
      nodeName: "Get Market Price",
      nodeType: "getMarketPrice",
      status: "failed",
      input: { upstream: [] },
      startedAt: "2026-01-01T00:00:00.000Z",
      finishedAt: "2026-01-01T00:00:01.000Z",
      duration: 1000,
      error: { code: "API_ERROR", message: "Request failed." },
    }],
    validation: { valid: true, errors: [], warnings: [] },
  };
  const executions = Array.from({ length: MAX_STORED_EXECUTIONS + 5 }, (_, index) => ({
    workflowId: "workflow-1",
    workflowName: "BTC monitor",
    runType: "scheduled",
    result: { ...result, executionId: `execution-${index}` },
    savedAt: result.finishedAt,
  }));

  assert.equal(service.save(executions), true);
  const loaded = service.load();
  assert.equal(loaded.length, MAX_STORED_EXECUTIONS);
  assert.equal(loaded[0].result.nodeResults[0].error.message, "Request failed.");
  assert.equal(JSON.parse(storage.getItem(EXECUTION_STORAGE_KEY)).executions.length, MAX_STORED_EXECUTIONS);
});

test("storage failures do not crash the application", () => {
  const failingStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("storage full"); },
  };

  assert.deepEqual(createWorkflowStorage(failingStorage).load(), []);
  assert.equal(createWorkflowStorage(failingStorage).save([]), false);
  assert.deepEqual(createExecutionStorage(failingStorage).load(), []);
  assert.equal(createExecutionStorage(failingStorage).save([]), false);
});
