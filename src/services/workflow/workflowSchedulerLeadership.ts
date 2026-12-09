const SCHEDULER_LOCK_NAME = "finflow-workflow-scheduler-leader-v1";
const SCHEDULER_LEASE_KEY = "finflow.workflow-scheduler-leader.v1";
const LEASE_MS = 60_000;
const HEARTBEAT_MS = 10_000;
const RETRY_MS = 5_000;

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

interface LeaderLease {
  owner: string;
  expiresAt: number;
}

export interface WorkflowSchedulerLeadershipEnvironment {
  locks?: LockManagerLike;
  storage?: StorageLike;
  now?: () => number;
  setInterval?: (callback: () => void, milliseconds: number) => unknown;
  clearInterval?: (handle: unknown) => void;
}

function getBrowserEnvironment(): WorkflowSchedulerLeadershipEnvironment {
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
  return globalThis.crypto?.randomUUID?.() ?? `scheduler-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readLease(storage: StorageLike): LeaderLease | undefined {
  try {
    const value = JSON.parse(storage.getItem(SCHEDULER_LEASE_KEY) ?? "null") as Partial<LeaderLease> | null;
    if (value && typeof value.owner === "string" && typeof value.expiresAt === "number") {
      return value as LeaderLease;
    }
  } catch {
    // An invalid lease is treated as expired.
  }
  return undefined;
}

export function createWorkflowSchedulerLeadership(
  environment: WorkflowSchedulerLeadershipEnvironment = getBrowserEnvironment(),
) {
  const owner = createOwnerId();
  const now = environment.now ?? Date.now;

  return {
    start(onLeadershipChange: (isLeader: boolean) => void) {
      let stopped = false;
      let isLeader = false;
      let usingStorageLease = false;
      let releaseWebLock: (() => void) | undefined;
      let retryTimer: unknown;
      let heartbeatTimer: unknown;

      const setLeader = (next: boolean) => {
        if (isLeader === next) return;
        isLeader = next;
        onLeadershipChange(next);
      };

      const renewLease = () => {
        const storage = environment.storage;
        if (!storage || readLease(storage)?.owner !== owner) {
          if (heartbeatTimer !== undefined) environment.clearInterval?.(heartbeatTimer);
          heartbeatTimer = undefined;
          usingStorageLease = false;
          setLeader(false);
          return;
        }
        try {
          storage.setItem(SCHEDULER_LEASE_KEY, JSON.stringify({ owner, expiresAt: now() + LEASE_MS } satisfies LeaderLease));
        } catch {
          if (heartbeatTimer !== undefined) environment.clearInterval?.(heartbeatTimer);
          heartbeatTimer = undefined;
          usingStorageLease = false;
          setLeader(false);
        }
      };

      const tryStorageLease = () => {
        if (stopped || isLeader) return;
        const storage = environment.storage;
        if (!storage) return;
        const current = readLease(storage);
        if (current && current.owner !== owner && current.expiresAt > now()) return;
        try {
          storage.setItem(SCHEDULER_LEASE_KEY, JSON.stringify({ owner, expiresAt: now() + LEASE_MS } satisfies LeaderLease));
          if (readLease(storage)?.owner !== owner) return;
          usingStorageLease = true;
          setLeader(true);
          heartbeatTimer = environment.setInterval?.(renewLease, HEARTBEAT_MS);
        } catch {
          setLeader(false);
        }
      };

      const tryWebLock = () => {
        if (stopped || isLeader || !environment.locks) return;
        void environment.locks.request(
          SCHEDULER_LOCK_NAME,
          { mode: "exclusive", ifAvailable: true },
          async (lock) => {
            if (!lock || stopped) return;
            setLeader(true);
            await new Promise<void>((resolve) => { releaseWebLock = resolve; });
            releaseWebLock = undefined;
            setLeader(false);
          },
        ).catch(() => {
          if (!stopped && !isLeader) tryStorageLease();
        });
      };

      const tryAcquire = () => {
        if (environment.locks) tryWebLock();
        else tryStorageLease();
      };

      tryAcquire();
      retryTimer = environment.setInterval?.(tryAcquire, RETRY_MS);

      const stop = () => {
        stopped = true;
        if (retryTimer !== undefined) environment.clearInterval?.(retryTimer);
        if (heartbeatTimer !== undefined) environment.clearInterval?.(heartbeatTimer);
        releaseWebLock?.();
        if (usingStorageLease && environment.storage && readLease(environment.storage)?.owner === owner) {
          try {
            environment.storage.removeItem(SCHEDULER_LEASE_KEY);
          } catch {
            // The bounded lease expires if storage cannot be cleared.
          }
        }
        usingStorageLease = false;
        setLeader(false);
      };

      if (typeof window !== "undefined") window.addEventListener("pagehide", stop);
      return () => {
        if (typeof window !== "undefined") window.removeEventListener("pagehide", stop);
        stop();
      };
    },
  };
}

export const workflowSchedulerLeadership = createWorkflowSchedulerLeadership();
