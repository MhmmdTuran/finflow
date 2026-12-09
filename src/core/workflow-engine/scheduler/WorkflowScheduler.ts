import { validateWorkflow } from "../graph/validateWorkflow.ts";
import type { WorkflowExecutionResult } from "../types/execution.ts";
import type { WorkflowDefinition } from "../types/workflow.ts";

export interface WorkflowTimerDriver {
  setInterval(callback: () => void, milliseconds: number): unknown;
  clearInterval(handle: unknown): void;
}

export interface ScheduleActivationResult {
  activated: boolean;
  message: string;
  scheduleCount: number;
  warnings: string[];
}

export type ScheduledWorkflowRunner = (
  workflow: WorkflowDefinition,
  triggerNodeId: string,
) => Promise<WorkflowExecutionResult | undefined>;

const systemTimerDriver: WorkflowTimerDriver = {
  setInterval(callback, milliseconds) {
    return globalThis.setInterval(callback, milliseconds);
  },
  clearInterval(handle) {
    globalThis.clearInterval(handle as number);
  },
};

function snapshotWorkflow(workflow: WorkflowDefinition): WorkflowDefinition {
  return {
    ...workflow,
    nodes: workflow.nodes.map((node) => ({
      ...node,
      configuration: { ...node.configuration },
    }) as WorkflowDefinition["nodes"][number]),
    edges: workflow.edges.map((edge) => ({ ...edge })),
  };
}

export class WorkflowScheduler {
  private readonly activeTimers = new Map<string, Map<string, unknown>>();
  private readonly inFlightWorkflows = new Set<string>();
  private readonly timerDriver: WorkflowTimerDriver;

  constructor(timerDriver: WorkflowTimerDriver = systemTimerDriver) {
    this.timerDriver = timerDriver;
  }

  validateActivation(workflow: WorkflowDefinition): ScheduleActivationResult {
    const validation = validateWorkflow(workflow);
    if (!validation.valid) {
      return {
        activated: false,
        message: "Fix workflow validation errors before activating it.",
        scheduleCount: 0,
        warnings: validation.errors.map((issue) => issue.message),
      };
    }

    const scheduleNodes = workflow.nodes.filter((node) => node.type === "scheduleTrigger");
    const priceAlertNodes = workflow.nodes.filter((node) => node.type === "priceAlertTrigger");
    if (scheduleNodes.length === 0) {
      return {
        activated: false,
        message: "Activation requires at least one Schedule Trigger.",
        scheduleCount: 0,
        warnings: [],
      };
    }
    if (priceAlertNodes.length > 0) {
      return {
        activated: false,
        message: "Price Alert Trigger activation needs a connected market-data provider and is not supported yet.",
        scheduleCount: 0,
        warnings: [],
      };
    }

    const disconnected = validation.warnings.filter(
      (issue) => issue.code === "UNREACHABLE_NODE" || issue.code === "DISCONNECTED_NODE",
    );
    if (disconnected.length > 0) {
      return {
        activated: false,
        message: "Connect every node to a trigger before activating this workflow.",
        scheduleCount: 0,
        warnings: disconnected.map((issue) => issue.message),
      };
    }
    const scheduleIds = new Set(scheduleNodes.map((node) => node.id));
    const reachableFromSchedule = new Set(scheduleIds);
    const pending = [...scheduleIds];
    while (pending.length > 0) {
      const current = pending.pop()!;
      for (const edge of workflow.edges) {
        if (edge.source !== current || reachableFromSchedule.has(edge.target)) continue;
        reachableFromSchedule.add(edge.target);
        pending.push(edge.target);
      }
    }
    const scheduledActionsMissingPath = workflow.nodes.filter(
      (node) =>
        node.type !== "manualTrigger" &&
        node.type !== "scheduleTrigger" &&
        !reachableFromSchedule.has(node.id),
    );
    if (scheduledActionsMissingPath.length > 0) {
      return {
        activated: false,
        message: "Every action must be reachable from a Schedule Trigger to activate this workflow.",
        scheduleCount: 0,
        warnings: scheduledActionsMissingPath.map((node) => `${node.name} is not connected to a Schedule Trigger.`),
      };
    }

    return {
      activated: true,
      message: "Schedule configuration is valid.",
      scheduleCount: scheduleNodes.length,
      warnings: validation.warnings.map((issue) => issue.message),
    };
  }

  activate(
    workflow: WorkflowDefinition,
    runScheduled: ScheduledWorkflowRunner,
  ): ScheduleActivationResult {
    if (this.activeTimers.has(workflow.id)) {
      return {
        activated: false,
        message: "This workflow is already active in the current app session.",
        scheduleCount: this.activeTimers.get(workflow.id)?.size ?? 0,
        warnings: [],
      };
    }

    const activation = this.validateActivation(workflow);
    if (!activation.activated) return activation;
    const validation = validateWorkflow(workflow);

    const snapshot = snapshotWorkflow(workflow);
    const timers = new Map<string, unknown>();
    for (const node of snapshot.nodes) {
      if (node.type !== "scheduleTrigger") continue;
      const intervalMs = node.configuration.intervalMinutes * 60_000;
      const handle = this.timerDriver.setInterval(() => {
        void this.runIfIdle(snapshot, node.id, runScheduled).catch(() => undefined);
      }, intervalMs);
      timers.set(node.id, handle);
    }

    this.activeTimers.set(workflow.id, timers);
    return {
      activated: true,
      message: "Schedule Trigger is active while this app session remains open.",
      scheduleCount: timers.size,
      warnings: validation.warnings.map((issue) => issue.message),
    };
  }

  pause(workflowId: string): boolean {
    const timers = this.activeTimers.get(workflowId);
    if (!timers) return false;
    for (const handle of timers.values()) this.timerDriver.clearInterval(handle);
    this.activeTimers.delete(workflowId);
    return true;
  }

  stopAll(): void {
    for (const workflowId of this.activeTimers.keys()) this.pause(workflowId);
  }

  isActive(workflowId: string): boolean {
    return this.activeTimers.has(workflowId);
  }

  getActiveWorkflowIds(): string[] {
    return [...this.activeTimers.keys()];
  }

  async runExclusive<T>(
    workflowId: string,
    task: () => Promise<T>,
  ): Promise<{ started: true; value: T } | { started: false }> {
    if (this.inFlightWorkflows.has(workflowId)) return { started: false };
    this.inFlightWorkflows.add(workflowId);
    try {
      return { started: true, value: await task() };
    } finally {
      this.inFlightWorkflows.delete(workflowId);
    }
  }

  private async runIfIdle(
    workflow: WorkflowDefinition,
    triggerNodeId: string,
    runScheduled: ScheduledWorkflowRunner,
  ) {
    await this.runExclusive(workflow.id, () => runScheduled(workflow, triggerNodeId));
  }
}

export const workflowScheduler = new WorkflowScheduler();
