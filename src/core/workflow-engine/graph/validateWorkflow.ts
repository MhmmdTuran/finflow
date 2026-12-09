import type {
  WorkflowValidationIssue,
  WorkflowValidationResult,
} from "../types/execution.ts";
import { getWorkflowNodePortContract } from "../types/nodePorts.ts";
import {
  isWorkflowNodeKind,
  type WorkflowDefinition,
  type WorkflowDefinitionEdge,
  type WorkflowDefinitionNode,
  type WorkflowNodeKind,
} from "../types/workflow.ts";
import { topologicalSort } from "./topologicalSort.ts";

const triggerKinds = new Set<WorkflowNodeKind>([
  "manualTrigger",
  "scheduleTrigger",
  "priceAlertTrigger",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateConfiguration(
  kind: WorkflowNodeKind,
  rawConfiguration: unknown,
  nodeId: string,
): WorkflowValidationIssue[] {
  const issues: WorkflowValidationIssue[] = [];
  const addError = (code: string, message: string) =>
    issues.push({ code, message, severity: "error", nodeId });

  if (!isRecord(rawConfiguration)) {
    addError("INVALID_CONFIGURATION", "Node configuration is missing or invalid.");
    return issues;
  }

  const config = rawConfiguration;
  switch (kind) {
    case "manualTrigger":
      if (config.triggerMode !== "manual") {
        addError("INVALID_TRIGGER_MODE", "Manual Trigger must use manual trigger mode.");
      }
      break;
    case "scheduleTrigger":
      if (
        !isFiniteNumber(config.intervalMinutes) ||
        !Number.isInteger(config.intervalMinutes) ||
        config.intervalMinutes < 1 ||
        config.intervalMinutes > 1440
      ) {
        addError("INVALID_SCHEDULE_INTERVAL", "Run interval must be a whole number from 1 to 1,440 minutes.");
      }
      if (!isNonEmptyString(config.timeZone)) {
        addError("MISSING_TIME_ZONE", "Schedule time zone is required.");
      }
      break;
    case "priceAlertTrigger":
      if (!isNonEmptyString(config.symbol)) {
        addError("MISSING_MARKET_SYMBOL", "Market symbol is required.");
      }
      if (config.comparator !== "above" && config.comparator !== "below") {
        addError("INVALID_COMPARATOR", "Price alert condition must be above or below the threshold.");
      }
      if (!isFiniteNumber(config.threshold) || config.threshold <= 0) {
        addError("INVALID_THRESHOLD", "Price threshold must be a number greater than zero.");
      }
      break;
    case "getMarketPrice":
    case "getFundingRate":
      if (!isNonEmptyString(config.symbol)) {
        addError("MISSING_MARKET_SYMBOL", "Market symbol is required.");
      }
      break;
    case "mathematicalOperation":
      if (!isNonEmptyString(config.leftOperand) || !isNonEmptyString(config.rightOperand)) {
        addError("MISSING_OPERAND", "Both mathematical operands are required.");
      }
      if (!["add", "subtract", "multiply", "divide"].includes(String(config.operator))) {
        addError("INVALID_MATH_OPERATOR", "Choose a supported mathematical operation.");
      }
      break;
    case "compareValues":
      if (!isNonEmptyString(config.leftOperand) || !isNonEmptyString(config.rightOperand)) {
        addError("MISSING_OPERAND", "Both comparison values are required.");
      }
      if (
        ![
          "greaterThan",
          "greaterThanOrEqual",
          "lessThan",
          "lessThanOrEqual",
          "equal",
        ].includes(String(config.operator))
      ) {
        addError("INVALID_COMPARISON_OPERATOR", "Choose a supported comparison operation.");
      }
      break;
    case "sendNotification":
      if (!isNonEmptyString(config.title)) {
        addError("MISSING_NOTIFICATION_TITLE", "Notification title is required.");
      }
      if (!isNonEmptyString(config.message)) {
        addError("MISSING_NOTIFICATION_MESSAGE", "Notification message is required.");
      }
      break;
  }

  return issues;
}

function makeResult(
  errors: WorkflowValidationIssue[],
  warnings: WorkflowValidationIssue[],
): WorkflowValidationResult {
  return { valid: errors.length === 0, errors, warnings };
}

export function validateWorkflow(workflow: unknown): WorkflowValidationResult {
  const errors: WorkflowValidationIssue[] = [];
  const warnings: WorkflowValidationIssue[] = [];
  const addError = (code: string, message: string, nodeId?: string, edgeId?: string) =>
    errors.push({ code, message, severity: "error", nodeId, edgeId });
  const addWarning = (code: string, message: string, nodeId?: string, edgeId?: string) =>
    warnings.push({ code, message, severity: "warning", nodeId, edgeId });
  if (!isRecord(workflow)) {
    addError("INVALID_WORKFLOW", "Workflow graph is missing or invalid.");
    return makeResult(errors, warnings);
  }

  if (!isNonEmptyString(workflow.id)) addError("MISSING_WORKFLOW_ID", "Workflow ID is required.");
  if (!isNonEmptyString(workflow.name)) addError("MISSING_WORKFLOW_NAME", "Workflow name is required.");
  if (!Array.isArray(workflow.nodes)) addError("INVALID_NODES", "Workflow nodes must be a list.");
  if (!Array.isArray(workflow.edges)) addError("INVALID_EDGES", "Workflow connections must be a list.");
  if (!Array.isArray(workflow.nodes) || !Array.isArray(workflow.edges)) {
    return makeResult(errors, warnings);
  }

  const nodesById = new Map<string, WorkflowDefinitionNode>();
  const rawNodes = workflow.nodes as unknown[];

  for (const rawNode of rawNodes) {
    if (!isRecord(rawNode)) {
      addError("INVALID_NODE", "A workflow node is malformed.");
      continue;
    }

    const nodeId = isNonEmptyString(rawNode.id) ? rawNode.id : undefined;
    if (!nodeId) addError("MISSING_NODE_ID", "Every node must have a non-empty ID.");
    else if (nodesById.has(nodeId)) addError("DUPLICATE_NODE_ID", `Node ID “${nodeId}” is used more than once.`, nodeId);

    if (!isWorkflowNodeKind(rawNode.type)) {
      addError("UNKNOWN_NODE_TYPE", `Node “${nodeId ?? "unknown"}” has an unsupported type.`, nodeId);
      continue;
    }

    if (!isNonEmptyString(rawNode.name)) addError("MISSING_NODE_NAME", "Node name is required.", nodeId);
    if (typeof rawNode.description !== "string") {
      addError("INVALID_NODE_DESCRIPTION", "Node description must be text.", nodeId);
    }

    if (nodeId) {
      errors.push(...validateConfiguration(rawNode.type, rawNode.configuration, nodeId));
      nodesById.set(nodeId, rawNode as unknown as WorkflowDefinitionNode);
    }
  }

  const triggerNodes = [...nodesById.values()].filter((node) => triggerKinds.has(node.type));
  if (triggerNodes.length === 0) {
    addError("MISSING_TRIGGER", "Add at least one trigger before running this workflow.");
  }

  const edgesById = new Map<string, WorkflowDefinitionEdge>();
  const edgeKeys = new Set<string>();
  const validEdges: WorkflowDefinitionEdge[] = [];

  for (const rawEdge of workflow.edges as unknown[]) {
    if (!isRecord(rawEdge)) {
      addError("INVALID_EDGE", "A workflow connection is malformed.");
      continue;
    }

    const edgeId = isNonEmptyString(rawEdge.id) ? rawEdge.id : undefined;
    const sourceId = isNonEmptyString(rawEdge.source) ? rawEdge.source : undefined;
    const targetId = isNonEmptyString(rawEdge.target) ? rawEdge.target : undefined;
    if (!edgeId) addError("MISSING_EDGE_ID", "Every connection must have a non-empty ID.");
    else if (edgesById.has(edgeId)) addError("DUPLICATE_EDGE_ID", `Connection ID “${edgeId}” is used more than once.`, undefined, edgeId);
    if (!sourceId || !targetId) {
      addError("MISSING_EDGE_ENDPOINT", "Every connection must have a source and target.", undefined, edgeId);
      continue;
    }

    const source = nodesById.get(sourceId);
    const target = nodesById.get(targetId);
    if (!source || !target) {
      addError("UNKNOWN_EDGE_ENDPOINT", "Connection refers to a node that does not exist.", undefined, edgeId);
      continue;
    }
    if (sourceId === targetId) {
      addError("SELF_CONNECTION", "A node cannot connect to itself.", sourceId, edgeId);
      continue;
    }

    const sourceHandle = rawEdge.sourceHandle;
    const targetHandle = rawEdge.targetHandle;
    const sourcePorts = getWorkflowNodePortContract(source.type);
    const targetPorts = getWorkflowNodePortContract(target.type);
    const validSourceHandles: readonly string[] = sourcePorts.outputs;
    if (typeof sourceHandle !== "string" || !validSourceHandles.includes(sourceHandle)) {
      addError("INVALID_SOURCE_HANDLE", `Connection uses an invalid output on “${source.name}”.`, sourceId, edgeId);
    }
    if (typeof targetHandle !== "string" || targetPorts.input !== targetHandle) {
      addError("INVALID_TARGET_HANDLE", `Connection uses an invalid input on “${target.name}”.`, targetId, edgeId);
    }

    const edgeKey = `${sourceId}|${String(sourceHandle)}|${targetId}|${String(targetHandle)}`;
    if (edgeKeys.has(edgeKey)) addError("DUPLICATE_CONNECTION", "This connection already exists.", targetId, edgeId);
    edgeKeys.add(edgeKey);

    const edge = rawEdge as unknown as WorkflowDefinitionEdge;
    if (edgeId) edgesById.set(edgeId, edge);
    validEdges.push(edge);
  }

  const nodes = [...nodesById.values()];
  const topological = topologicalSort(nodes, validEdges);
  if (topological.cycleNodeIds.length > 0) {
    addError(
      "CYCLE_DETECTED",
      `Workflow contains a cycle involving: ${topological.cycleNodeIds.join(", ")}. Cycles are not supported.`,
    );
  }

  const outgoing = new Map<string, string[]>();
  const degree = new Map(nodes.map((node) => [node.id, 0]));
  for (const edge of validEdges) {
    outgoing.set(edge.source, [...(outgoing.get(edge.source) ?? []), edge.target]);
    degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1);
    degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1);
  }

  const reachable = new Set(triggerNodes.map((node) => node.id));
  const pending = [...reachable];
  while (pending.length > 0) {
    const current = pending.pop()!;
    for (const next of outgoing.get(current) ?? []) {
      if (reachable.has(next)) continue;
      reachable.add(next);
      pending.push(next);
    }
  }

  for (const node of nodes) {
    if (!reachable.has(node.id)) {
      addWarning("UNREACHABLE_NODE", `“${node.name}” is disconnected from every trigger. Connect the flow before running it.`, node.id);
    }
    if ((degree.get(node.id) ?? 0) === 0) {
      addWarning("DISCONNECTED_NODE", `“${node.name}” has no connections. Connect the node before running this workflow.`, node.id);
    }
  }

  return makeResult(errors, warnings);
}

export function sortWorkflow(workflow: WorkflowDefinition) {
  return topologicalSort(workflow.nodes, workflow.edges);
}
