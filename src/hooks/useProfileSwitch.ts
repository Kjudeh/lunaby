import { MMKV } from "react-native-mmkv";

import { getChildProfileById } from "@/services/profile/ProfileService";
import { useProfileStore } from "@/stores";

let _mmkv: MMKV | null = null;
function getMmkv(): MMKV {
  if (!_mmkv) _mmkv = new MMKV({ id: "profile-state" });
  return _mmkv;
}
/** @deprecated use getMmkv() — kept for callers that reference mmkv directly */
const mmkv = { getString: (k: string) => getMmkv().getString(k), set: (k: string, v: string) => getMmkv().set(k, v) };
export const ACTIVE_CHILD_KEY = "lunaby_active_child_id";

export function useProfileSwitch(): {
  switchProfile: (profileId: string) => Promise<void>;
} {
  const { setActiveChild } = useProfileStore();

  async function switchProfile(profileId: string): Promise<void> {
    const profile = await getChildProfileById(profileId);
    if (!profile) return;

    setActiveChild(profile);
    mmkv.set(ACTIVE_CHILD_KEY, profileId);
  }

  return { switchProfile };
}

/**
 * Reads the persisted active child ID from MMKV.
 * Used by app/_layout.tsx on startup to restore session.
 */
export function getPersistedActiveChildId(): string | null {
  return mmkv.getString(ACTIVE_CHILD_KEY) ?? null;
}

/**
 * Persists the active child ID to MMKV.
 * Call after setActiveChild() to survive app restarts.
 */
export function persistActiveChildId(id: string): void {
  mmkv.set(ACTIVE_CHILD_KEY, id);
}
