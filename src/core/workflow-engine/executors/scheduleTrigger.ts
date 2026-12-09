import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executeScheduleTrigger: WorkflowNodeExecutor<"scheduleTrigger"> = (
  node,
  _input,
  context,
) => ({
  triggerType: "schedule",
  intervalMinutes: node.configuration.intervalMinutes,
  timeZone: node.configuration.timeZone,
  simulated: context.mode === "test",
  triggeredAt: context.now().toISOString(),
});
