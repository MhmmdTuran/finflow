import { create } from "zustand";

export interface WorkflowNotification { id: string; workflowId: string; workflowName: string; title: string; message: string; createdAt: string; read: boolean }
interface NotificationState { items: WorkflowNotification[]; add: (item: Omit<WorkflowNotification, "id" | "read">) => void; markRead: (id: string) => void; clear: () => void }

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  add: (item) => set((state) => ({ items: [{ ...item, id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}`, read: false }, ...state.items] })),
  markRead: (id) => set((state) => ({ items: state.items.map((item) => item.id === id ? { ...item, read: true } : item) })),
  clear: () => set({ items: [] }),
}));
