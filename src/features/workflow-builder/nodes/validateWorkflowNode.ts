import type { WorkflowNodeData } from "../types/workflow";

export function validateWorkflowNode(data: WorkflowNodeData): string[] {
  const errors: string[] = [];

  if (!data.name.trim()) {
    errors.push("Node name is required.");
  }

  switch (data.kind) {
    case "manualTrigger":
      break;
    case "scheduleTrigger":
      if (!Number.isFinite(data.configuration.intervalMinutes)) {
        errors.push("Enter a valid run interval.");
      } else if (
        data.configuration.intervalMinutes < 1 ||
        data.configuration.intervalMinutes > 1440
      ) {
        errors.push("Interval must be between 1 and 1,440 minutes.");
      }
      if (!data.configuration.timeZone.trim()) {
        errors.push("Time zone is required.");
      }
      break;
    case "priceAlertTrigger":
      if (!data.configuration.symbol.trim()) {
        errors.push("Market symbol is required.");
      }
      if (
        !Number.isFinite(data.configuration.threshold) ||
        data.configuration.threshold <= 0
      ) {
        errors.push("Price threshold must be greater than zero.");
      }
      break;
    case "getMarketPrice":
    case "getFundingRate":
      if (!data.configuration.symbol.trim()) {
        errors.push("Market symbol is required.");
      }
      break;
    case "mathematicalOperation":
      if (!data.configuration.leftOperand.trim() || !data.configuration.rightOperand.trim()) {
        errors.push("Both operands are required.");
      }
      break;
    case "compareValues":
      if (!data.configuration.leftOperand.trim() || !data.configuration.rightOperand.trim()) {
        errors.push("Both values are required.");
      }
      break;
    case "sendNotification":
      if (!data.configuration.title.trim()) {
        errors.push("Notification title is required.");
      }
      if (!data.configuration.message.trim()) {
        errors.push("Notification message is required.");
      }
      break;
  }

  return errors;
}
