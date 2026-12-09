import type { WorkflowExecutionResult } from "../../core/workflow-engine/types/execution.ts";

export const EXECUTION_STORAGE_KEY = "finflow.execution-history.v1";
const EXECUTION_STORAGE_VERSION = 1;
export const MAX_STORED_EXECUTIONS = 250;

export type ExecutionRunType = "manual" | "scheduled";

export interface StoredExecution {
  workflowId: string;
  workflowName: string;
  runType: ExecutionRunType;
  result: WorkflowExecutionResult;
  savedAt: string;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface ExecutionStorageEnvelope {
  version: number;
  executions: StoredExecution[];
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

function isStoredExecution(value: unknown): value is StoredExecution {
  if (!isRecord(value) || !isRecord(value.result)) return false;
  const result = value.result;
  return (
    typeof value.workflowId === "string" &&
    typeof value.workflowName === "string" &&
    (value.runType === "manual" || value.runType === "scheduled") &&
    typeof value.savedAt === "string" &&
    typeof result.executionId === "string" &&
    typeof result.workflowId === "string" &&
    (result.mode === "test" || result.mode === "scheduled") &&
    (result.status === "success" || result.status === "failed" || result.status === "rejected") &&
    typeof result.startedAt === "string" &&
    typeof result.finishedAt === "string" &&
    typeof result.duration === "number" && Number.isFinite(result.duration) &&
    Array.isArray(result.nodeResults) &&
    isRecord(result.validation) &&
    Array.isArray(result.validation.errors) &&
    Array.isArray(result.validation.warnings)
  );
}

export function createExecutionStorage(storage?: StorageLike) {
  const getStorage = () => storage ?? getBrowserStorage();

  return {
    load(): StoredExecution[] {
      try {
        const raw = getStorage()?.getItem(EXECUTION_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as ExecutionStorageEnvelope;
        if (
          parsed.version !== EXECUTION_STORAGE_VERSION ||
          !Array.isArray(parsed.executions)
        ) {
          return [];
        }
        return parsed.executions.filter(isStoredExecution).slice(0, MAX_STORED_EXECUTIONS);
      } catch {
        return [];
      }
    },

    save(executions: StoredExecution[]): boolean {
      try {
        const target = getStorage();
        if (!target) return false;
        const envelope: ExecutionStorageEnvelope = {
          version: EXECUTION_STORAGE_VERSION,
          executions: executions.slice(0, MAX_STORED_EXECUTIONS),
        };
        target.setItem(EXECUTION_STORAGE_KEY, JSON.stringify(envelope));
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const executionStorage = createExecutionStorage();
