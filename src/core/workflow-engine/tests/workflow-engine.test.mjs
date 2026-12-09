import assert from "node:assert/strict";
import test from "node:test";
import { executeWorkflow } from "../engine/executeWorkflow.ts";
import { validateWorkflow } from "../graph/validateWorkflow.ts";
import { toEngineWorkflow } from "../../../features/workflow-builder/nodes/toEngineWorkflow.ts";
import { demoMarketDataAdapter } from "../executors/demoMarketDataAdapter.ts";

function createBranchWorkflow(threshold = "100") {
  return {
    id: "workflow-test",
    name: "Branch test",
    nodes: [
      {
        id: "manual",
        type: "manualTrigger",
        name: "Manual Trigger",
        description: "Start test",
        configuration: { triggerMode: "manual" },
      },
      {
        id: "price",
        type: "getMarketPrice",
        name: "Get Market Price",
        description: "DEMO price",
        configuration: { symbol: "BTC-USDT" },
      },
      {
        id: "compare",
        type: "compareValues",
        name: "Compare Values",
        description: "Select one path",
        configuration: {
          leftOperand: "price",
          operator: "greaterThan",
          rightOperand: threshold,
        },
      },
      {
        id: "notify-true",
        type: "sendNotification",
        name: "True notification",
        description: "Output event",
        configuration: { title: "True", message: "True path ran" },
      },
      {
        id: "notify-false",
        type: "sendNotification",
        name: "False notification",
        description: "Output event",
        configuration: { title: "False", message: "False path ran" },
      },
    ],
    edges: [
      { id: "e1", source: "manual", sourceHandle: "output", target: "price", targetHandle: "input" },
      { id: "e2", source: "price", sourceHandle: "output", target: "compare", targetHandle: "input" },
      { id: "e3", source: "compare", sourceHandle: "true", target: "notify-true", targetHandle: "input" },
      { id: "e4", source: "compare", sourceHandle: "false", target: "notify-false", targetHandle: "input" },
    ],
  };
}

test("test execution follows only the selected TRUE branch and labels demo data", async () => {
  const result = await executeWorkflow(
    createBranchWorkflow("100"),
    { mode: "test" },
    { createId: () => "run-true" },
  );

  assert.equal(result.status, "success");
  assert.equal(result.mode, "test");
  assert.equal(result.executionId, "run-true");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "compare")?.selectedBranch, "true");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-true")?.status, "success");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-false")?.status, "skipped");
  assert.match(result.nodeResults.find((node) => node.nodeId === "notify-false")?.skipReason, /TRUE branch/);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "price")?.output?.isDemo, true);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-true")?.output?.queued, true);
});

test("test execution follows only the selected FALSE branch", async () => {
  const result = await executeWorkflow(createBranchWorkflow("200"), { mode: "test" });

  assert.equal(result.status, "success");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "compare")?.selectedBranch, "false");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-true")?.status, "skipped");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-false")?.status, "success");
});

test("manual live-market workflow resolves markPrice, emits progress, and queues its TRUE notification", async () => {
  const graph = createBranchWorkflow("0");
  graph.nodes.find((node) => node.id === "compare").configuration.leftOperand = "markPrice";
  const progress = [];
  const result = await executeWorkflow(graph, { mode: "test", triggerNodeIds: ["manual"] }, {
    marketData: {
      getMarketPrice: async (symbol) => ({ symbol, markPrice: 42, price: 42, indexPrice: 41, lastPrice: 43, source: "BingX", isDemo: false, retrievedAt: new Date().toISOString() }),
      getFundingRate: async (symbol) => ({ symbol, fundingRate: 0, fundingIntervalHours: 8, nextFundingTime: Date.now() + 1, source: "BingX", isDemo: false, retrievedAt: new Date().toISOString() }),
    },
    onNodeResult: (node) => progress.push([node.nodeName, node.status]),
  });
  assert.equal(result.status, "success");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "price")?.output?.markPrice, 42);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "compare")?.selectedBranch, "true");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notify-true")?.output?.eventType, "notification");
  assert.ok(progress.some(([, status]) => status === "running"));
  assert.ok(progress.some(([, status]) => status === "success"));
});

test("validator rejects duplicate node IDs, invalid handles, and cycles", () => {
  const graph = createBranchWorkflow();
  graph.nodes.push({ ...graph.nodes[1], id: "price" });
  graph.edges.push({ id: "bad-handle", source: "manual", sourceHandle: "wrong", target: "compare", targetHandle: "input" });
  graph.edges.push({ id: "cycle-a", source: "price", sourceHandle: "output", target: "manual", targetHandle: "input" });

  const result = validateWorkflow(graph);
  const codes = new Set(result.errors.map((issue) => issue.code));
  assert.equal(result.valid, false);
  assert.ok(codes.has("DUPLICATE_NODE_ID"));
  assert.ok(codes.has("INVALID_SOURCE_HANDLE"));
  assert.ok(codes.has("INVALID_TARGET_HANDLE"));
  assert.ok(codes.has("CYCLE_DETECTED"));
});

test("validator reports unreachable nodes and engine rejects disconnected workflows", async () => {
  const graph = createBranchWorkflow();
  graph.nodes.push({
    id: "orphan",
    type: "sendNotification",
    name: "Orphan",
    description: "Not connected",
    configuration: { title: "Unused", message: "Unused" },
  });
  const withOrphan = validateWorkflow(graph);
  assert.equal(withOrphan.valid, true);
  assert.ok(withOrphan.warnings.some((issue) => issue.nodeId === "orphan" && issue.code === "UNREACHABLE_NODE"));
  const disconnectedRun = await executeWorkflow(graph, { mode: "test" });
  assert.equal(disconnectedRun.status, "rejected");
  assert.ok(disconnectedRun.validation.errors.some((issue) => issue.code === "UNREACHABLE_NODE"));

  const withoutTrigger = validateWorkflow({
    ...graph,
    nodes: graph.nodes.filter((node) => node.type !== "manualTrigger"),
    edges: graph.edges.filter((edge) => edge.source !== "manual"),
  });
  assert.equal(withoutTrigger.valid, false);
  assert.ok(withoutTrigger.errors.some((issue) => issue.code === "MISSING_TRIGGER"));
});

test("market adapter failures are attached to their node and stop only that path", async () => {
  const adapter = {
    ...demoMarketDataAdapter,
    getMarketPrice() {
      throw new Error("Mock provider unavailable");
    },
  };
  const result = await executeWorkflow(createBranchWorkflow(), { mode: "test" }, { marketData: adapter });

  assert.equal(result.status, "failed");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "price")?.error?.message, "Mock provider unavailable");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "compare")?.status, "skipped");
});

test("funding-rate output can be calculated and compared downstream", async () => {
  const graph = {
    id: "workflow-funding",
    name: "Funding calculation",
    nodes: [
      {
        id: "schedule",
        type: "scheduleTrigger",
        name: "Schedule",
        description: "Simulated schedule",
        configuration: { intervalMinutes: 5, timeZone: "UTC" },
      },
      {
        id: "funding",
        type: "getFundingRate",
        name: "Funding rate",
        description: "DEMO input",
        configuration: { symbol: "BTC-USDT" },
      },
      {
        id: "scale",
        type: "mathematicalOperation",
        name: "Scale rate",
        description: "Calculate basis points",
        configuration: { leftOperand: "fundingRate", operator: "multiply", rightOperand: "100000" },
      },
      {
        id: "compare",
        type: "compareValues",
        name: "Compare",
        description: "Check value",
        configuration: { leftOperand: "value", operator: "greaterThan", rightOperand: "0" },
      },
    ],
    edges: [
      { id: "e1", source: "schedule", sourceHandle: "output", target: "funding", targetHandle: "input" },
      { id: "e2", source: "funding", sourceHandle: "output", target: "scale", targetHandle: "input" },
      { id: "e3", source: "scale", sourceHandle: "output", target: "compare", targetHandle: "input" },
    ],
  };

  const result = await executeWorkflow(graph, { mode: "test" });
  assert.equal(result.status, "success");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "funding")?.output?.fundingRate, 0.0001);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "scale")?.output?.value, 10);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "compare")?.selectedBranch, "true");
});

test("a simulated price alert does not activate its output path when the threshold is not met", async () => {
  const graph = {
    id: "workflow-price-alert",
    name: "Price alert test",
    nodes: [
      {
        id: "alert",
        type: "priceAlertTrigger",
        name: "Price alert",
        description: "DEMO trigger",
        configuration: { symbol: "BTC-USDT", comparator: "above", threshold: 200 },
      },
      {
        id: "notification",
        type: "sendNotification",
        name: "Notification event",
        description: "Never delivered",
        configuration: { title: "Test", message: "Alert fired" },
      },
    ],
    edges: [{ id: "e1", source: "alert", sourceHandle: "output", target: "notification", targetHandle: "input" }],
  };

  const result = await executeWorkflow(graph, { mode: "test" });
  assert.equal(result.status, "success");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "alert")?.output?.triggered, false);
  assert.equal(result.nodeResults.find((node) => node.nodeId === "notification")?.status, "skipped");
});

test("division by zero becomes a node error instead of an uncaught exception", async () => {
  const graph = {
    id: "workflow-math-error",
    name: "Math error",
    nodes: [
      {
        id: "manual",
        type: "manualTrigger",
        name: "Manual",
        description: "Start",
        configuration: { triggerMode: "manual" },
      },
      {
        id: "divide",
        type: "mathematicalOperation",
        name: "Divide",
        description: "Invalid divisor",
        configuration: { leftOperand: "10", operator: "divide", rightOperand: "0" },
      },
    ],
    edges: [{ id: "e1", source: "manual", sourceHandle: "output", target: "divide", targetHandle: "input" }],
  };

  const result = await executeWorkflow(graph, { mode: "test" });
  assert.equal(result.status, "failed");
  assert.equal(result.nodeResults.find((node) => node.nodeId === "divide")?.error?.code, "DIVISION_BY_ZERO");
});

test("Builder adapter preserves workflow identity, edge IDs, and branch handle names", () => {
  const builderGraph = {
    name: "From Builder",
    nodes: [
      {
        id: "condition",
        type: "compareValues",
        position: { x: 10, y: 20 },
        data: {
          kind: "compareValues",
          name: "Compare",
          description: "Condition",
          configuration: { leftOperand: "price", operator: "greaterThan", rightOperand: "100" },
        },
      },
    ],
    edges: [{ id: "edge-true", source: "condition", target: "target", sourceHandle: "true", targetHandle: "input" }],
  };

  const engineGraph = toEngineWorkflow(builderGraph, "draft-1");
  assert.equal(engineGraph.id, "draft-1");
  assert.equal(engineGraph.nodes[0].type, "compareValues");
  assert.equal(engineGraph.edges[0].sourceHandle, "true");
  assert.equal(engineGraph.edges[0].id, "edge-true");
  assert.equal("position" in engineGraph.nodes[0], false);
});
