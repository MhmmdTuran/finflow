import type { WorkflowGraph } from "../../features/workflow-builder/types/workflow";

export const WORKFLOW_STORAGE_KEY = "finflow.workflows.v1";
const WORKFLOW_STORAGE_VERSION = 1;

export type WorkflowStatus = "active" | "paused";

export interface StoredWorkflow {
  id: string;
  name: string;
  description: string;
  graph: WorkflowGraph;
  status: WorkflowStatus;
  createdAt: string;
  updatedAt: string;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface WorkflowStorageEnvelope {
  version: number;
  workflows: StoredWorkflow[];
}

function getBrowserStorage(): StorageLike | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGraphNode(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.position) || !isRecord(value.data)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.type === "string" &&
    typeof value.position.x === "number" && Number.isFinite(value.position.x) &&
    typeof value.position.y === "number" && Number.isFinite(value.position.y) &&
    typeof value.data.kind === "string" &&
    value.data.kind === value.type &&
    typeof value.data.name === "string" &&
    typeof value.data.description === "string" &&
    isRecord(value.data.configuration)
  );
}

function isGraphEdge(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.source === "string" &&
    typeof value.target === "string"
  );
}

function isStoredWorkflow(value: unknown): value is StoredWorkflow {
  if (!isRecord(value)) return false;
  const graph = value.graph;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.description === "string" &&
    (value.status === "active" || value.status === "paused") &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    isRecord(graph) &&
    typeof graph.name === "string" &&
    Array.isArray(graph.nodes) && graph.nodes.every(isGraphNode) &&
    Array.isArray(graph.edges) && graph.edges.every(isGraphEdge)
  );
}

export function createWorkflowStorage(storage?: StorageLike) {
  const getStorage = () => storage ?? getBrowserStorage();

  return {
    load(): StoredWorkflow[] {
      try {
        const raw = getStorage()?.getItem(WORKFLOW_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as WorkflowStorageEnvelope;
        if (
          parsed.version !== WORKFLOW_STORAGE_VERSION ||
          !Array.isArray(parsed.workflows)
        ) {
          return [];
        }
        return parsed.workflows.filter(isStoredWorkflow);
      } catch {
        return [];
      }
    },

    save(workflows: StoredWorkflow[]): boolean {
      try {
        const target = getStorage();
        if (!target) return false;
        const envelope: WorkflowStorageEnvelope = {
          version: WORKFLOW_STORAGE_VERSION,
          workflows,
        };
        target.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify(envelope));
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const workflowStorage = createWorkflowStorage();
