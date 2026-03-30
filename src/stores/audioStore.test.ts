import { useAudioStore } from "./audioStore";

describe("audioStore", () => {
  beforeEach(() => {
    useAudioStore.getState().reset();
  });

  it("initialises with correct default state", () => {
    const { state } = useAudioStore.getState();
    expect(state.status).toBe("idle");
    expect(state.isPlaying).toBe(false);
    expect(state.currentStoryId).toBeNull();
    expect(state.positionSeconds).toBe(0);
    expect(state.durationSeconds).toBe(0);
    expect(state.speedLevel).toBe(1.0);
    expect(state.sleepTimerMinutes).toBeNull();
    expect(state.ambientVolume).toBe(0.4);
    expect(state.activeWordIndex).toBeNull();
  });

  it("updates state immutably via setState callback", () => {
    const store = useAudioStore.getState();
    store.setState((draft) => {
      draft.isPlaying = true;
      draft.currentStoryId = "story-123";
    });

    const updated = useAudioStore.getState().state;
    expect(updated.isPlaying).toBe(true);
    expect(updated.currentStoryId).toBe("story-123");
    // Unrelated fields are unchanged
    expect(updated.positionSeconds).toBe(0);
  });

  it("resets state to defaults", () => {
    useAudioStore.getState().setState((draft) => {
      draft.isPlaying = true;
      draft.currentStoryId = "story-abc";
    });
    useAudioStore.getState().reset();

    const { state } = useAudioStore.getState();
    expect(state.isPlaying).toBe(false);
    expect(state.currentStoryId).toBeNull();
  });
});
