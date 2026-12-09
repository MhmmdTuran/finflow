const LOCK_PREFIX = "finflow.workflow-execution-lock.v1:";
const LEASE_MS = 5 * 60_000;
const RENEW_INTERVAL_MS = 30_000;

interface LockManagerLike {
  request<T>(
    name: string,
    options: { mode: "exclusive"; ifAvailable: true },
    callback: (lock: unknown | null) => Promise<T>,
  ): Promise<T>;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface Lease {
  owner: string;
  expiresAt: number;
}

export interface WorkflowExecutionLockEnvironment {
  locks?: LockManagerLike;
  storage?: StorageLike;
  now?: () => number;
  setInterval?: (callback: () => void, milliseconds: number) => unknown;
  clearInterval?: (handle: unknown) => void;
}

export type LockResult<T> =
  | { acquired: true; value: T; mechanism: "web-lock" | "local-storage" | "session" }
  | { acquired: false; mechanism: "web-lock" | "local-storage" | "session" };

function browserEnvironment(): WorkflowExecutionLockEnvironment {
  let storage: StorageLike | undefined;
  try {
    storage = typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    storage = undefined;
  }
  const browserNavigator = typeof navigator === "undefined"
    ? undefined
    : navigator as Navigator & { locks?: LockManagerLike };
  return {
    locks: browserNavigator?.locks,
    storage,
    now: Date.now,
    setInterval: (callback, milliseconds) => globalThis.setInterval(callback, milliseconds),
    clearInterval: (handle) => globalThis.clearInterval(handle as number),
  };
}

function createOwnerId() {
  return globalThis.crypto?.randomUUID?.() ?? `lock-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readLease(storage: StorageLike, key: string): Lease | undefined {
  try {
    const parsed = JSON.parse(storage.getItem(key) ?? "null") as Partial<Lease> | null;
    if (
      parsed &&
      typeof parsed.owner === "string" &&
      typeof parsed.expiresAt === "number"
    ) {
      return parsed as Lease;
    }
  } catch {
    // Invalid or unavailable lease data is treated as an empty lock.
  }
  return undefined;
}

export function createWorkflowExecutionLock(
  environment: WorkflowExecutionLockEnvironment = browserEnvironment(),
) {
  const fallbackInFlight = new Set<string>();
  const now = environment.now ?? Date.now;

  async function withLease<T>(workflowId: string, task: () => Promise<T>): Promise<LockResult<T>> {
    const key = `${LOCK_PREFIX}${workflowId}`;
    const storage = environment.storage;
    const owner = createOwnerId();

    if (!storage) {
      if (fallbackInFlight.has(workflowId)) return { acquired: false, mechanism: "session" };
      fallbackInFlight.add(workflowId);
      try {
        return { acquired: true, value: await task(), mechanism: "session" };
      } finally {
        fallbackInFlight.delete(workflowId);
      }
    }

    const previous = readLease(storage, key);
    if (previous && previous.expiresAt > now()) {
      return { acquired: false, mechanism: "local-storage" };
    }

    const lease: Lease = { owner, expiresAt: now() + LEASE_MS };
    try {
      storage.setItem(key, JSON.stringify(lease));
      if (readLease(storage, key)?.owner !== owner) {
        return { acquired: false, mechanism: "local-storage" };
      }
    } catch {
      return { acquired: false, mechanism: "local-storage" };
    }

    const renew = () => {
      if (readLease(storage, key)?.owner !== owner) return;
      try {
        storage.setItem(key, JSON.stringify({ owner, expiresAt: now() + LEASE_MS } satisfies Lease));
      } catch {
        // The original lease expires naturally if storage becomes unavailable.
      }
    };
    const heartbeat = environment.setInterval?.(renew, RENEW_INTERVAL_MS);

    try {
      return { acquired: true, value: await task(), mechanism: "local-storage" };
    } finally {
      if (heartbeat !== undefined) environment.clearInterval?.(heartbeat);
      if (readLease(storage, key)?.owner === owner) {
        try {
          storage.removeItem(key);
        } catch {
          // The lease has a bounded expiry if explicit release is unavailable.
        }
      }
    }
  }

  return {
    async run<T>(workflowId: string, task: () => Promise<T>): Promise<LockResult<T>> {
      if (!environment.locks) return withLease(workflowId, task);
      try {
        const result = await environment.locks.request(
          `${LOCK_PREFIX}${workflowId}`,
          { mode: "exclusive", ifAvailable: true },
          async (lock) => lock
            ? { acquired: true as const, value: await task(), mechanism: "web-lock" as const }
            : { acquired: false as const, mechanism: "web-lock" as const },
        );
        return result;
      } catch {
        return withLease(workflowId, task);
      }
    },
  };
}

export const workflowExecutionLock = createWorkflowExecutionLock();
