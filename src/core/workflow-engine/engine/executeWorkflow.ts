import type {
  ExecutionError,
  NodeExecutionInput,
  NodeExecutionResult,
  WorkflowExecutionRequest,
  WorkflowExecutionResult,
  WorkflowValidationIssue,
} from "../types/execution.ts";
import {
  NodeExecutionFault,
  type NodeExecutionContext,
  type WorkflowEngineDependencies,
  type WorkflowNodeExecutor,
} from "../types/executor.ts";
import {
  type WorkflowDefinition,
  type WorkflowDefinitionNode,
  type WorkflowNodeKind,
  type WorkflowNodeOutput,
} from "../types/workflow.ts";
import { createExecutorRegistry } from "../executors/createExecutorRegistry.ts";
import { demoMarketDataAdapter } from "../executors/demoMarketDataAdapter.ts";
import { sortWorkflow, validateWorkflow } from "../graph/validateWorkflow.ts";

function createExecutionId() {
  return globalThis.crypto?.randomUUID?.() ?? `execution-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function errorIssue(code: string, message: string): WorkflowValidationIssue {
  return { code, message, severity: "error" };
}

function errorFrom(error: unknown): ExecutionError {
  if (error instanceof NodeExecutionFault) {
    return { code: error.code, message: error.message, details: error.details };
  }
  if (error instanceof Error) {
    return { code: "NODE_EXECUTION_FAILED", message: error.message };
  }
  return { code: "NODE_EXECUTION_FAILED", message: "Node execution failed with an unknown error." };
}

function toNodeExecutionInput(
  node: WorkflowDefinitionNode,
  activeEdges: WorkflowDefinition["edges"],
  outputsByNodeId: Map<string, WorkflowNodeOutput>,
  triggerRootsByNodeId: Map<string, { nodeId: string; type: WorkflowNodeKind }>,
): NodeExecutionInput {
  const upstream = activeEdges.flatMap((edge) => {
    const output = outputsByNodeId.get(edge.source);
    if (!output) return [];
    return [{
      nodeId: edge.source,
      output,
      sourceHandle: edge.sourceHandle ?? "output",
    }];
  });

  if (node.type === "manualTrigger" || node.type === "scheduleTrigger" || node.type === "priceAlertTrigger") {
    return { trigger: { nodeId: node.id, type: node.type }, upstream: [] };
  }

  const origin = activeEdges
    .map((edge) => triggerRootsByNodeId.get(edge.source))
    .find((trigger): trigger is { nodeId: string; type: WorkflowNodeKind } => Boolean(trigger));

  return { trigger: origin, upstream };
}

function skippedResult(
  node: WorkflowDefinitionNode,
  reason: string,
  timestamp: string,
): NodeExecutionResult {
  return {
    nodeId: node.id,
    nodeName: node.name,
    nodeType: node.type,
    status: "skipped",
    input: { upstream: [] },
    startedAt: timestamp,
    finishedAt: timestamp,
    duration: 0,
    skipReason: reason,
  };
}

function describeSkippedBranch(
  edges: WorkflowDefinition["edges"],
  nodeResultsById: Map<string, NodeExecutionResult>,
): string | undefined {
  for (const edge of edges) {
    const source = nodeResultsById.get(edge.source);
    if (source?.nodeType === "compareValues" && source.status === "success" && source.selectedBranch) {
      if (edge.sourceHandle !== source.selectedBranch) {
        return `Skipped because Compare Values selected the ${source.selectedBranch.toUpperCase()} branch.`;
      }
    }

    if (
      source?.nodeType === "priceAlertTrigger" &&
      source.status === "success" &&
      source.output?.triggered === false
    ) {
      return "Skipped because the simulated price alert condition was not met.";
    }
  }
  return undefined;
}

export async function executeWorkflow(
  workflow: WorkflowDefinition,
  request: WorkflowExecutionRequest,
  dependencies: Partial<WorkflowEngineDependencies> = {},
): Promise<WorkflowExecutionResult> {
  const now = dependencies.now ?? (() => new Date());
  const createId = dependencies.createId ?? createExecutionId;
  const executionId = createId();
  const startedAtDate = now();
  const startedAt = startedAtDate.toISOString();
  let validation = validateWorkflow(workflow);
  const disconnected = validation.warnings.filter((issue) => issue.code === "UNREACHABLE_NODE" || issue.code === "DISCONNECTED_NODE");
  if (disconnected.length > 0) {
    validation = { ...validation, valid: false, errors: [...validation.errors, ...disconnected.map((issue) => ({ ...issue, severity: "error" as const }))] };
  }

  const workflowNodes = Array.isArray(workflow.nodes) ? workflow.nodes : [];
  const nodesById = new Map(workflowNodes.map((node) => [node.id, node]));
  const triggerNodes = workflowNodes.filter(
    (node) =>
      node.type === "manualTrigger" ||
      node.type === "scheduleTrigger" ||
      node.type === "priceAlertTrigger",
  );

  const selectedTriggerIds = request.triggerNodeIds
    ? new Set(request.triggerNodeIds)
    : new Set(
        request.mode === "test"
          ? triggerNodes.map((node) => node.id)
          : [],
      );

  if (selectedTriggerIds.size === 0) {
    if (!validation.errors.some((issue) => issue.code === "MISSING_TRIGGER")) {
      validation = {
        ...validation,
        valid: false,
        errors: [...validation.errors, errorIssue("MISSING_EXECUTION_TRIGGER", "Choose a trigger to start this execution.")],
      };
    }
  }

  for (const triggerId of selectedTriggerIds) {
    const triggerNode = nodesById.get(triggerId);
    if (
      !triggerNode ||
      (triggerNode.type !== "manualTrigger" &&
        triggerNode.type !== "scheduleTrigger" &&
        triggerNode.type !== "priceAlertTrigger")
    ) {
      validation = {
        ...validation,
        valid: false,
        errors: [...validation.errors, errorIssue("INVALID_EXECUTION_TRIGGER", `“${triggerId}” is not a trigger node.`)],
      };
    } else if (request.mode === "scheduled" && triggerNode.type !== "scheduleTrigger") {
      validation = {
        ...validation,
        valid: false,
        errors: [...validation.errors, errorIssue("UNSUPPORTED_SCHEDULE_TRIGGER", "Scheduled runs can only start from Schedule Trigger nodes.")],
      };
    }
  }

  if (!validation.valid) {
    const finishedAtDate = now();
    const finishedAt = finishedAtDate.toISOString();
    return {
      workflowId: workflow.id,
      executionId,
      mode: request.mode,
      status: "rejected",
      startedAt,
      finishedAt,
      duration: Math.max(0, finishedAtDate.getTime() - startedAtDate.getTime()),
      nodeResults: [],
      validation,
    };
  }

  const topological = sortWorkflow(workflow);
  const incomingByNodeId = new Map<string, WorkflowDefinition["edges"]>();
  for (const edge of workflow.edges) {
    incomingByNodeId.set(edge.target, [...(incomingByNodeId.get(edge.target) ?? []), edge]);
  }

  const registry = createExecutorRegistry();
  const activeEdgeIds = new Set<string>();
  const outputsByNodeId = new Map<string, WorkflowNodeOutput>();
  const triggerRootsByNodeId = new Map<string, { nodeId: string; type: WorkflowNodeKind }>();
  const nodeResults: NodeExecutionResult[] = [];
  const nodeResultsById = new Map<string, NodeExecutionResult>();
  const executionContext: NodeExecutionContext = {
    workflowId: workflow.id,
    executionId,
    mode: request.mode,
    marketData: dependencies.marketData ?? demoMarketDataAdapter,
    now,
  };

  for (const nodeId of topological.orderedNodeIds) {
    const node = nodesById.get(nodeId);
    if (!node) continue;
    const isTrigger =
      node.type === "manualTrigger" ||
      node.type === "scheduleTrigger" ||
      node.type === "priceAlertTrigger";

    if (isTrigger && !selectedTriggerIds.has(node.id)) {
      const timestamp = now().toISOString();
      const result = skippedResult(node, "This trigger was not selected for this execution.", timestamp);
      nodeResults.push(result);
      nodeResultsById.set(node.id, result);
      dependencies.onNodeResult?.(result);
      continue;
    }

    const inbound = incomingByNodeId.get(node.id) ?? [];
    const activeInbound = isTrigger
      ? []
      : inbound.filter((edge) => activeEdgeIds.has(edge.id));

    if (!isTrigger && activeInbound.length === 0) {
      const timestamp = now().toISOString();
      const branchReason = describeSkippedBranch(inbound, nodeResultsById);
      const reason = branchReason ?? (
        inbound.length === 0
          ? "Node has no active trigger path."
          : "No incoming connection was selected by an active trigger or condition."
      );
      const result = skippedResult(node, reason, timestamp);
      nodeResults.push(result);
      nodeResultsById.set(node.id, result);
      dependencies.onNodeResult?.(result);
      continue;
    }

    const input = toNodeExecutionInput(
      node,
      activeInbound,
      outputsByNodeId,
      triggerRootsByNodeId,
    );
    const nodeStartedAtDate = now();
    const nodeStartedAt = nodeStartedAtDate.toISOString();
    dependencies.onNodeResult?.({ nodeId: node.id, nodeName: node.name, nodeType: node.type, status: "running", input, startedAt: nodeStartedAt, finishedAt: nodeStartedAt, duration: 0 });

    try {
      const executor = registry[node.type] as WorkflowNodeExecutor<WorkflowNodeKind>;
      const output = await executor(node as never, input, executionContext);
      const nodeFinishedAtDate = now();
      const selectedBranch =
        node.type === "compareValues"
          ? output.result === true
            ? "true"
            : "false"
          : undefined;
      const result: NodeExecutionResult = {
        nodeId: node.id,
        nodeName: node.name,
        nodeType: node.type,
        status: "success",
        input,
        output,
        startedAt: nodeStartedAt,
        finishedAt: nodeFinishedAtDate.toISOString(),
        duration: Math.max(0, nodeFinishedAtDate.getTime() - nodeStartedAtDate.getTime()),
        selectedBranch,
      };

      outputsByNodeId.set(node.id, output);
      nodeResults.push(result);
      nodeResultsById.set(node.id, result);
      dependencies.onNodeResult?.(result);

      if (isTrigger) triggerRootsByNodeId.set(node.id, { nodeId: node.id, type: node.type });
      else {
        const inheritedTrigger = input.trigger;
        if (inheritedTrigger) triggerRootsByNodeId.set(node.id, inheritedTrigger);
      }

      for (const edge of workflow.edges.filter((candidate) => candidate.source === node.id)) {
        if (node.type === "compareValues" && edge.sourceHandle !== selectedBranch) continue;
        if (node.type === "priceAlertTrigger" && output.triggered === false) continue;
        activeEdgeIds.add(edge.id);
      }
    } catch (error) {
      const nodeFinishedAtDate = now();
      const result: NodeExecutionResult = {
        nodeId: node.id,
        nodeName: node.name,
        nodeType: node.type,
        status: "failed",
        input,
        startedAt: nodeStartedAt,
        finishedAt: nodeFinishedAtDate.toISOString(),
        duration: Math.max(0, nodeFinishedAtDate.getTime() - nodeStartedAtDate.getTime()),
        error: errorFrom(error),
      };
      nodeResults.push(result);
      nodeResultsById.set(node.id, result);
      dependencies.onNodeResult?.(result);
    }
  }

  const finishedAtDate = now();
  const finishedAt = finishedAtDate.toISOString();
  return {
    workflowId: workflow.id,
    executionId,
    mode: request.mode,
    status: nodeResults.some((result) => result.status === "failed") ? "failed" : "success",
    startedAt,
    finishedAt,
    duration: Math.max(0, finishedAtDate.getTime() - startedAtDate.getTime()),
    nodeResults,
    validation,
  };
}
