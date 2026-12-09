import { create } from "zustand";
import {
  workflowStorage,
  type StoredWorkflow,
  type WorkflowStatus,
} from "../services/storage/workflowStorage.ts";

interface WorkflowState {
  workflows: StoredWorkflow[];
  saveWorkflow: (workflow: StoredWorkflow) => boolean;
  setWorkflowStatus: (workflowId: string, status: WorkflowStatus) => boolean;
  deleteWorkflow: (workflowId: string) => boolean;
  reloadFromStorage: () => void;
}

function persistAndUpdate(
  workflows: StoredWorkflow[],
  set: (partial: Pick<WorkflowState, "workflows">) => void,
) {
  if (!workflowStorage.save(workflows)) return false;
  set({ workflows });
  return true;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflows: workflowStorage.load(),

  saveWorkflow: (workflow) => {
    const previous = get().workflows.find((item) => item.id === workflow.id);
    const next = [
      { ...workflow, createdAt: previous?.createdAt ?? workflow.createdAt },
      ...get().workflows.filter((item) => item.id !== workflow.id),
    ];
    return persistAndUpdate(next, set);
  },

  setWorkflowStatus: (workflowId, status) => {
    const workflows = get().workflows.map((workflow) =>
      workflow.id === workflowId
        ? { ...workflow, status, updatedAt: new Date().toISOString() }
        : workflow,
    );
    if (!workflows.some((workflow) => workflow.id === workflowId)) return false;
    const persisted = workflowStorage.save(workflows);
    set({ workflows });
    return persisted;
  },

  deleteWorkflow: (workflowId) => {
    const workflows = get().workflows.filter((workflow) => workflow.id !== workflowId);
    if (workflows.length === get().workflows.length) return false;
    return persistAndUpdate(workflows, set);
  },

  reloadFromStorage: () => set({ workflows: workflowStorage.load() }),
}));
