import { NodeExecutionFault, type WorkflowNodeExecutor } from "../types/executor.ts";
import { resolveOperand } from "./resolveOperand.ts";

export const executeMathematicalOperation: WorkflowNodeExecutor<"mathematicalOperation"> = (
  node,
  input,
) => {
  const left = resolveOperand(node.configuration.leftOperand, input);
  const right = resolveOperand(node.configuration.rightOperand, input);
  let value: number;

  switch (node.configuration.operator) {
    case "add":
      value = left + right;
      break;
    case "subtract":
      value = left - right;
      break;
    case "multiply":
      value = left * right;
      break;
    case "divide":
      if (right === 0) {
        throw new NodeExecutionFault("DIVISION_BY_ZERO", "Cannot divide by zero.");
      }
      value = left / right;
      break;
  }

  if (!Number.isFinite(value)) {
    throw new NodeExecutionFault("NON_FINITE_RESULT", "Mathematical operation did not produce a finite number.");
  }

  return {
    value,
    left,
    operator: node.configuration.operator,
    right,
  };
};
