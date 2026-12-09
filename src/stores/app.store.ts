import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { themeStorage } from "../services/storage/themeStorage";

export type ThemePreference = "dark" | "light" | "system";

interface AppState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: "dark",
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "finflow:app-settings",
      storage: createJSONStorage(() => themeStorage),
      version: 1,
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);
