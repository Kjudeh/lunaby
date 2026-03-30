/**
 * subscriptionStore — global premium entitlement state (Stories 10.1–10.3).
 * Story cards and player subscribe to `hasPremium` to show/hide lock overlays.
 */
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

interface SubscriptionState {
  hasPremium: boolean;
  lastCheckedAt: number | null; // Unix ms
}

interface SubscriptionStore {
  state: SubscriptionState;
  setHasPremium: (value: boolean) => void;
  setLastCheckedAt: (ts: number) => void;
}

export const useSubscriptionStore = create<SubscriptionStore>()(
  immer((set) => ({
    state: { hasPremium: false, lastCheckedAt: null },
    setHasPremium: (value) =>
      set((store) => {
        store.state.hasPremium = value;
      }),
    setLastCheckedAt: (ts) =>
      set((store) => {
        store.state.lastCheckedAt = ts;
      }),
  })),
);
