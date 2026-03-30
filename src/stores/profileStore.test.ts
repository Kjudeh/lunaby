import type { ChildProfile } from "@/types/profile";

import { useProfileStore } from "./profileStore";

describe("profileStore", () => {
  beforeEach(() => {
    useProfileStore.getState().reset();
  });

  it("initialises with correct default state", () => {
    const { state } = useProfileStore.getState();
    expect(state.activeChildId).toBeNull();
    expect(state.profiles).toEqual([]);
    expect(state.parentSessionExpiresAt).toBeNull();
    expect(state.status).toBe("idle");
  });

  it("updates profiles immutably via setState callback", () => {
    const profile: ChildProfile = {
      id: "child-1",
      parentId: "parent-1",
      name: "Luna",
      companionName: "Finn",
      ageBand: "explorer",
      avatarAnimal: "fox",
      avatarKey: "fox",
      language: "en",
      bedtime: "20:00",
      syncPending: false,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    useProfileStore.getState().setState((draft) => {
      draft.profiles.push(profile);
      draft.activeChildId = profile.id;
    });

    const updated = useProfileStore.getState().state;
    expect(updated.profiles).toHaveLength(1);
    expect(updated.profiles[0]?.name).toBe("Luna");
    expect(updated.activeChildId).toBe("child-1");
  });

  it("resets state to defaults", () => {
    useProfileStore.getState().setState((draft) => {
      draft.activeChildId = "child-1";
      draft.status = "success";
    });
    useProfileStore.getState().reset();

    const { state } = useProfileStore.getState();
    expect(state.activeChildId).toBeNull();
    expect(state.status).toBe("idle");
  });
});
