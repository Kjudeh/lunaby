import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import type { AppTheme } from "@/constants/theme";

interface UIState {
  currentTheme: AppTheme;
  isThemeTransitioning: boolean;
  isBedtimeMode: boolean;
  activeModal: string | null;
}

interface UIStore {
  state: UIState;
  setState: (updater: (draft: UIState) => void) => void;
  setTheme: (theme: AppTheme) => void;
  resetTheme: () => void;
  reset: () => void;
}

const defaultUIState: UIState = {
  currentTheme: "default-night",
  isThemeTransitioning: false,
  isBedtimeMode: false,
  activeModal: null,
};

export const useUIStore = create<UIStore>()(
  immer((set) => ({
    state: defaultUIState,
    setState: (updater) =>
      set((store) => {
        updater(store.state);
      }),
    setTheme: (theme) => {
      set((store) => {
        store.state.currentTheme = theme;
        store.state.isThemeTransitioning = true;
      });
      setTimeout(() => {
        set((store) => {
          store.state.isThemeTransitioning = false;
        });
      }, 500);
    },
    resetTheme: () => {
      set((store) => {
        store.state.currentTheme = "default-night";
        store.state.isThemeTransitioning = true;
      });
      setTimeout(() => {
        set((store) => {
          store.state.isThemeTransitioning = false;
        });
      }, 500);
    },
    reset: () =>
      set((store) => {
        store.state = defaultUIState;
      }),
  })),
);
