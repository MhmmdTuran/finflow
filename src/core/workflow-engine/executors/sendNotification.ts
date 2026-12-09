import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executeSendNotification: WorkflowNodeExecutor<"sendNotification"> = (
  node,
  _input,
  context,
) => ({
  eventType: "notification",
  title: node.configuration.title,
  message: node.configuration.message,
  createdAt: context.now().toISOString(),
  queued: true,
});
