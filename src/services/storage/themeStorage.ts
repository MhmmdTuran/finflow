import type { StateStorage } from "zustand/middleware";

export const themeStorage: StateStorage = {
  getItem(name) {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Theme changes still work for the current session if storage is unavailable.
    }
  },
  removeItem(name) {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore unavailable storage; the app can continue without saved preferences.
    }
  },
};
