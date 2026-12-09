import type { WorkflowNodeExecutor } from "../types/executor.ts";
import { resolveOperand } from "./resolveOperand.ts";

export const executeCompareValues: WorkflowNodeExecutor<"compareValues"> = (node, input) => {
  const left = resolveOperand(node.configuration.leftOperand, input);
  const right = resolveOperand(node.configuration.rightOperand, input);
  let result: boolean;

  switch (node.configuration.operator) {
    case "greaterThan":
      result = left > right;
      break;
    case "greaterThanOrEqual":
      result = left >= right;
      break;
    case "lessThan":
      result = left < right;
      break;
    case "lessThanOrEqual":
      result = left <= right;
      break;
    case "equal":
      result = left === right;
      break;
  }

  return {
    left,
    operator: node.configuration.operator,
    right,
    result,
  };
};
