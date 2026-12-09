import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowSchedulerLeadership } from "../workflowSchedulerLeadership.ts";

class FakeTimerDriver {
  nextId = 0;
  callbacks = new Map();
  setInterval(callback) {
    const id = ++this.nextId;
    this.callbacks.set(id, callback);
    return id;
  }
  clearInterval(id) { this.callbacks.delete(id); }
  fireAll() { for (const callback of this.callbacks.values()) callback(); }
}

function createLockManager() {
  const held = new Set();
  return {
    async request(name, _options, callback) {
      if (held.has(name)) return callback(null);
      held.add(name);
      try { return await callback({}); }
      finally { held.delete(name); }
    },
  };
}

test("only one app tab owns scheduled workflow timers at a time", async () => {
  const locks = createLockManager();
  const timer = new FakeTimerDriver();
  const environment = { locks, setInterval: timer.setInterval.bind(timer), clearInterval: timer.clearInterval.bind(timer) };
  const firstTab = createWorkflowSchedulerLeadership(environment);
  const secondTab = createWorkflowSchedulerLeadership(environment);
  const firstStates = [];
  const secondStates = [];
  const stopFirst = firstTab.start((state) => firstStates.push(state));
  const stopSecond = secondTab.start((state) => secondStates.push(state));
  await Promise.resolve();
  await Promise.resolve();

  assert.deepEqual(firstStates, [true]);
  assert.deepEqual(secondStates, []);
  stopFirst();
  await new Promise((resolve) => setTimeout(resolve, 0));
  timer.fireAll();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(firstStates, [true, false]);
  assert.deepEqual(secondStates, [true]);
  stopSecond();
});

test("local-storage lease hands scheduler ownership to another tab", () => {
  const values = new Map();
  const storage = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
  const timer = new FakeTimerDriver();
  const environment = {
    storage,
    now: () => 1_000,
    setInterval: timer.setInterval.bind(timer),
    clearInterval: timer.clearInterval.bind(timer),
  };
  const firstStates = [];
  const secondStates = [];
  const stopFirst = createWorkflowSchedulerLeadership(environment).start((state) => firstStates.push(state));
  const stopSecond = createWorkflowSchedulerLeadership(environment).start((state) => secondStates.push(state));

  assert.deepEqual(firstStates, [true]);
  assert.deepEqual(secondStates, []);
  stopFirst();
  timer.fireAll();
  assert.deepEqual(secondStates, [true]);
  stopSecond();
});
