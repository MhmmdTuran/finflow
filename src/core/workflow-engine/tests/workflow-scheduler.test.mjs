import assert from "node:assert/strict";
import test from "node:test";
import { WorkflowScheduler } from "../scheduler/WorkflowScheduler.ts";
import { useExecutionHistoryStore } from "../../../stores/executionHistory.store.ts";
import { useNotificationStore } from "../../../stores/notification.store.ts";
import { runScheduledWorkflow } from "../../../services/workflow/workflowExecutionService.ts";

function createScheduledWorkflow(withPriceAlert = false) {
  const nodes = [
    {
      id: "schedule",
      type: "scheduleTrigger",
      name: "Schedule Trigger",
      description: "Every minute",
      configuration: { intervalMinutes: 1, timeZone: "UTC" },
    },
    {
      id: "notification",
      type: "sendNotification",
      name: "Send Notification",
      description: "Notify when schedule fires",
      configuration: { title: "Scheduled run", message: "Workflow ran." },
    },
  ];
  if (withPriceAlert) {
    nodes.push({
      id: "price-alert",
      type: "priceAlertTrigger",
      name: "Price Alert Trigger",
      description: "Needs provider",
      configuration: { symbol: "BTC-USDT", comparator: "above", threshold: 100 },
    });
  }
  const edges = [{ id: "schedule-notification", source: "schedule", target: "notification", sourceHandle: "output", targetHandle: "input" }];
  return { id: "scheduled-workflow", name: "Schedule", nodes, edges };
}

class FakeTimerDriver {
  nextId = 0;
  timers = new Map();
  cleared = [];

  setInterval(callback, milliseconds) {
    const id = `timer-${++this.nextId}`;
    this.timers.set(id, { callback, milliseconds });
    return id;
  }

  clearInterval(id) {
    this.cleared.push(id);
    this.timers.delete(id);
  }

  fire(id) {
    this.timers.get(id)?.callback();
  }
}

test("scheduler registers a one-minute interval, blocks overlap, and pauses", async () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  const pending = createScheduledWorkflow();
  let executionCount = 0;
  let finishExecution;
  const activation = scheduler.activate(pending, async () => {
    executionCount += 1;
    return new Promise((resolve) => {
      finishExecution = resolve;
    });
  });

  assert.equal(activation.activated, true);
  assert.equal(activation.scheduleCount, 1);
  assert.deepEqual([...clock.timers.values()].map((timer) => timer.milliseconds), [60_000]);
  const timerId = [...clock.timers.keys()][0];
  clock.fire(timerId);
  await Promise.resolve();
  clock.fire(timerId);
  await Promise.resolve();
  assert.equal(executionCount, 1);

  finishExecution({ status: "success" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(scheduler.pause(pending.id), true);
  assert.equal(scheduler.isActive(pending.id), false);
  assert.deepEqual(clock.cleared, [timerId]);
});

test("scheduler refuses activation when price-alert triggers need a provider", () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  const result = scheduler.activate(createScheduledWorkflow(true), async () => ({ status: "success" }));

  assert.equal(result.activated, false);
  assert.match(result.message, /market-data provider/);
  assert.equal(clock.timers.size, 0);
});

test("pausing stops future ticks while an execution already started can finish", async () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  let finishExecution;
  let executionCount = 0;
  const workflow = createScheduledWorkflow();
  scheduler.activate(workflow, async () => {
    executionCount += 1;
    return new Promise((resolve) => { finishExecution = resolve; });
  });

  const timerId = [...clock.timers.keys()][0];
  clock.fire(timerId);
  await Promise.resolve();
  assert.equal(executionCount, 1);
  assert.equal(scheduler.pause(workflow.id), true);
  clock.fire(timerId);
  await Promise.resolve();
  assert.equal(executionCount, 1);
  finishExecution({ status: "success" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(scheduler.isActive(workflow.id), false);
});

test("scheduler can reactivate after pause without duplicating timers", () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  const workflow = createScheduledWorkflow();
  const runner = async () => ({ status: "success" });

  assert.equal(scheduler.activate(workflow, runner).activated, true);
  assert.equal(scheduler.pause(workflow.id), true);
  assert.equal(scheduler.activate(workflow, runner).activated, true);
  assert.equal(clock.timers.size, 1);
});

test("scheduler refuses disconnected workflows", () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  const workflow = createScheduledWorkflow();
  workflow.edges = [];

  const result = scheduler.validateActivation(workflow);
  assert.equal(result.activated, false);
  assert.match(result.message, /Connect every node/);
  assert.equal(clock.timers.size, 0);
});

test("one-minute timer runs the workflow and records its in-app notification", async () => {
  const clock = new FakeTimerDriver();
  const scheduler = new WorkflowScheduler(clock);
  const workflow = createScheduledWorkflow();
  const previousHistory = useExecutionHistoryStore.getState().executions;
  const previousNotifications = useNotificationStore.getState().items;
  scheduler.activate(workflow, runScheduledWorkflow);

  clock.fire([...clock.timers.keys()][0]);
  await new Promise((resolve) => setTimeout(resolve, 0));

  const execution = useExecutionHistoryStore.getState().executions.find((item) => item.workflowId === workflow.id);
  const notification = useNotificationStore.getState().items.find((item) => item.workflowId === workflow.id);
  assert.equal(execution?.runType, "scheduled");
  assert.equal(execution?.result.status, "success");
  assert.ok(notification);
  scheduler.pause(workflow.id);
  useExecutionHistoryStore.setState({ executions: previousHistory });
  useNotificationStore.setState({ items: previousNotifications });
});
