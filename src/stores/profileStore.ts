import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import type { LoadingState } from "@/types/audio";
import type { ChildProfile } from "@/types/profile";

interface ProfileState {
  activeChildId: string | null;
  activeChild: ChildProfile | null;
  profiles: ChildProfile[];
  allProfiles: ChildProfile[];
  parentSession: Session | null;
  parentSessionExpiresAt: string | null; // ISO 8601
  status: LoadingState;
}

interface ProfileStore {
  state: ProfileState;
  setState: (updater: (draft: ProfileState) => void) => void;
  setParentSession: (session: Session | null) => void;
  clearParentSession: () => void;
  setAllProfiles: (profiles: ChildProfile[]) => void;
  addProfile: (profile: ChildProfile) => void;
  setActiveChild: (profile: ChildProfile | null) => void;
  reset: () => void;
}

const defaultProfileState: ProfileState = {
  activeChildId: null,
  activeChild: null,
  profiles: [],
  allProfiles: [],
  parentSession: null,
  parentSessionExpiresAt: null,
  status: "idle",
};

export const useProfileStore = create<ProfileStore>()(
  immer((set) => ({
    state: defaultProfileState,
    setState: (updater) =>
      set((store) => {
        updater(store.state);
      }),
    setParentSession: (session) =>
      set((store) => {
        store.state.parentSession = session;
        store.state.parentSessionExpiresAt = session?.expires_at
          ? new Date(session.expires_at * 1000).toISOString()
          : null;
      }),
    clearParentSession: () =>
      set((store) => {
        store.state.parentSession = null;
        store.state.parentSessionExpiresAt = null;
      }),
    setAllProfiles: (profiles) =>
      set((store) => {
        store.state.allProfiles = profiles;
        store.state.profiles = profiles;
      }),
    addProfile: (profile) =>
      set((store) => {
        store.state.allProfiles.push(profile);
        store.state.profiles.push(profile);
      }),
    setActiveChild: (profile) =>
      set((store) => {
        store.state.activeChild = profile;
        store.state.activeChildId = profile?.id ?? null;
      }),
    reset: () =>
      set((store) => {
        store.state = defaultProfileState;
      }),
  })),
);
