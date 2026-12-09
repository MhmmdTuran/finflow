import { create } from "zustand";
import {
  executionStorage,
  type StoredExecution,
} from "../services/storage/executionStorage.ts";

interface ExecutionHistoryState {
  executions: StoredExecution[];
  addExecution: (execution: StoredExecution) => boolean;
  reloadFromStorage: () => void;
}

export const useExecutionHistoryStore = create<ExecutionHistoryState>((set, get) => ({
  executions: executionStorage.load(),

  addExecution: (execution) => {
    const next = [execution, ...get().executions].slice(0, 250);
    const persisted = executionStorage.save(next);
    set({ executions: next });
    return persisted;
  },

  reloadFromStorage: () => set({ executions: executionStorage.load() }),
}));
