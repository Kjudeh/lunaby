/**
 * audioStore action tests — immutable state updates
 */
import { act, renderHook } from "@testing-library/react-native";

import { useAudioStore } from "../audioStore";

function freshStore() {
  return renderHook(() => useAudioStore());
}

beforeEach(() => {
  // Reset Zustand store to default state
  useAudioStore.getState().reset();
});

describe("audioStore actions", () => {
  it("setPlaying toggles isPlaying", () => {
    const { result } = freshStore();
    act(() => result.current.setPlaying(true));
    expect(result.current.state.isPlaying).toBe(true);
    act(() => result.current.setPlaying(false));
    expect(result.current.state.isPlaying).toBe(false);
  });

  it("setPosition updates positionSeconds", () => {
    const { result } = freshStore();
    act(() => result.current.setPosition(42));
    expect(result.current.state.positionSeconds).toBe(42);
  });

  it("setDuration updates durationSeconds", () => {
    const { result } = freshStore();
    act(() => result.current.setDuration(300));
    expect(result.current.state.durationSeconds).toBe(300);
  });

  it("setStoryId updates currentStoryId", () => {
    const { result } = freshStore();
    act(() => result.current.setStoryId("story-abc"));
    expect(result.current.state.currentStoryId).toBe("story-abc");
  });

  it("setSpeed updates speedLevel", () => {
    const { result } = freshStore();
    act(() => result.current.setSpeed(1.25));
    expect(result.current.state.speedLevel).toBe(1.25);
  });

  it("setSleepTimer updates sleepTimerMinutes", () => {
    const { result } = freshStore();
    act(() => result.current.setSleepTimer(15));
    expect(result.current.state.sleepTimerMinutes).toBe(15);
  });

  it("setAmbientVolume updates ambientVolume", () => {
    const { result } = freshStore();
    act(() => result.current.setAmbientVolume(0.5));
    expect(result.current.state.ambientVolume).toBe(0.5);
  });

  it("reset restores defaults", () => {
    const { result } = freshStore();
    act(() => {
      result.current.setPlaying(true);
      result.current.setPosition(100);
      result.current.setStoryId("abc");
    });
    act(() => result.current.reset());
    expect(result.current.state.isPlaying).toBe(false);
    expect(result.current.state.positionSeconds).toBe(0);
    expect(result.current.state.currentStoryId).toBeNull();
  });

  it("state updates are immutable (no reference mutation)", () => {
    const { result } = freshStore();
    const stateBefore = result.current.state;
    act(() => result.current.setPosition(99));
    expect(result.current.state).not.toBe(stateBefore);
    expect(stateBefore.positionSeconds).toBe(0); // original unchanged
  });
});
