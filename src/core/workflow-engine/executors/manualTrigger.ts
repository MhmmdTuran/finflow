import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executeManualTrigger: WorkflowNodeExecutor<"manualTrigger"> = (
  _node,
  _input,
  context,
) => ({
  triggerType: "manual",
  simulated: context.mode === "test",
  triggeredAt: context.now().toISOString(),
});
