import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowExecutionLock } from "../workflowExecutionLock.ts";

function createSharedStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

test("two app sessions sharing browser storage cannot run the same workflow at once", async () => {
  const storage = createSharedStorage();
  const environment = { storage, now: () => 1_000, setInterval: () => 1, clearInterval: () => {} };
  const firstTab = createWorkflowExecutionLock(environment);
  const secondTab = createWorkflowExecutionLock(environment);
  let release;
  const firstRun = firstTab.run("workflow-1", () => new Promise((resolve) => { release = resolve; }));
  await Promise.resolve();

  const secondRun = await secondTab.run("workflow-1", async () => "duplicate");
  assert.deepEqual(secondRun, { acquired: false, mechanism: "local-storage" });
  release("first result");
  assert.deepEqual(await firstRun, { acquired: true, value: "first result", mechanism: "local-storage" });
  assert.equal(storage.getItem("finflow.workflow-execution-lock.v1:workflow-1"), null);
});

test("Web Locks API uses a shared exclusive lock when available", async () => {
  const held = new Set();
  const locks = {
    async request(name, _options, callback) {
      if (held.has(name)) return callback(null);
      held.add(name);
      try { return await callback({}); }
      finally { held.delete(name); }
    },
  };
  const firstTab = createWorkflowExecutionLock({ locks });
  const secondTab = createWorkflowExecutionLock({ locks });
  let release;
  const firstRun = firstTab.run("workflow-2", () => new Promise((resolve) => { release = resolve; }));
  await Promise.resolve();
  assert.deepEqual(await secondTab.run("workflow-2", async () => "duplicate"), {
    acquired: false,
    mechanism: "web-lock",
  });
  release("done");
  assert.deepEqual(await firstRun, { acquired: true, value: "done", mechanism: "web-lock" });
});

test("failed task releases its browser lease", async () => {
  const storage = createSharedStorage();
  const lock = createWorkflowExecutionLock({ storage, now: () => 1_000 });
  await assert.rejects(lock.run("workflow-3", async () => { throw new Error("failed"); }), /failed/);
  assert.equal(storage.getItem("finflow.workflow-execution-lock.v1:workflow-3"), null);
});
