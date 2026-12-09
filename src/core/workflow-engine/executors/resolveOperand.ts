import type { NodeExecutionInput } from "../types/execution.ts";
import { NodeExecutionFault } from "../types/executor.ts";

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function resolveOperand(expression: string, input: NodeExecutionInput): number {
  const normalized = expression.trim();
  if (!normalized) {
    throw new NodeExecutionFault("EMPTY_OPERAND", "Operand is empty.");
  }

  const literal = Number(normalized);
  if (Number.isFinite(literal)) return literal;

  const matches = input.upstream.flatMap(({ output }) => {
    const candidate =
      normalized === "value" ? output.value : output[normalized];
    const number = toFiniteNumber(candidate);
    return number === undefined ? [] : [number];
  });

  if (matches.length === 0) {
    throw new NodeExecutionFault(
      "UNRESOLVED_OPERAND",
      `Could not resolve “${normalized}” from connected node outputs. Use a number or an available output field.`,
    );
  }
  if (matches.length > 1) {
    throw new NodeExecutionFault(
      "AMBIGUOUS_OPERAND",
      `More than one connected node provides “${normalized}”. Use a single upstream value before this operation.`,
    );
  }

  return matches[0];
}
