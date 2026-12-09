import assert from "node:assert/strict";
import test from "node:test";

test("runtime restores active schedules on app startup and can be restarted cleanly", async () => {
  const values = new Map();
  const localStorage = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
  const workflow = {
    id: "restored-workflow",
    name: "Restored one-minute workflow",
    description: "Resumes on app startup",
    graph: {
      name: "Restored one-minute workflow",
      nodes: [
        { id: "schedule", type: "scheduleTrigger", position: { x: 10, y: 10 }, data: { kind: "scheduleTrigger", name: "Every minute", description: "", configuration: { intervalMinutes: 1, timeZone: "UTC" } } },
        { id: "notification", type: "sendNotification", position: { x: 10, y: 160 }, data: { kind: "sendNotification", name: "Send Notification", description: "", configuration: { title: "Scheduled run", message: "The workflow ran." } } },
      ],
      edges: [{ id: "edge-1", source: "schedule", target: "notification", sourceHandle: "output", targetHandle: "input" }],
    },
    status: "active",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  localStorage.setItem("finflow.workflows.v1", JSON.stringify({ version: 1, workflows: [workflow] }));

  const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: { localStorage, addEventListener() {}, removeEventListener() {} },
  });

  try {
    const { startWorkflowRuntime } = await import("../workflowRuntime.ts");
    const { workflowScheduler } = await import("../../../core/workflow-engine/scheduler/WorkflowScheduler.ts");

    const stopFirst = startWorkflowRuntime();
    assert.equal(workflowScheduler.isActive("restored-workflow"), true);
    stopFirst();
    assert.equal(workflowScheduler.isActive("restored-workflow"), false);

    const stopSecond = startWorkflowRuntime();
    assert.equal(workflowScheduler.isActive("restored-workflow"), true);
    stopSecond();
  } finally {
    if (originalWindowDescriptor) Object.defineProperty(globalThis, "window", originalWindowDescriptor);
    else delete globalThis.window;
  }
});
