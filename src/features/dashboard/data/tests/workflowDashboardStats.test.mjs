import assert from "node:assert/strict";
import test from "node:test";
import { calculateWorkflowDashboardStats } from "../workflowDashboardStats.ts";

test("dashboard statistics use only persisted workflow and latest execution records", () => {
  const workflows = [
    { id: "active-1", status: "active" },
    { id: "paused-1", status: "paused" },
    { id: "paused-2", status: "paused" },
  ];
  const executions = [
    { workflowId: "active-1", result: { status: "failed" } },
    { workflowId: "active-1", result: { status: "success" } },
    { workflowId: "paused-1", result: { status: "rejected" } },
  ];

  assert.deepEqual(calculateWorkflowDashboardStats(workflows, executions), {
    total: 3,
    active: 1,
    paused: 2,
    failed: 2,
  });
});

test("dashboard reports zeroes when no real records exist", () => {
  assert.deepEqual(calculateWorkflowDashboardStats([], []), {
    total: 0,
    active: 0,
    paused: 0,
    failed: 0,
  });
});
