/**
 * uiStore tests — theme management
 */
import { useUIStore } from "../uiStore";

beforeEach(() => {
  jest.useFakeTimers();
  useUIStore.getState().reset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("uiStore.setTheme()", () => {
  it("updates currentTheme", () => {
    useUIStore.getState().setTheme("magical-dreams");
    expect(useUIStore.getState().state.currentTheme).toBe("magical-dreams");
  });

  it("sets isThemeTransitioning = true immediately", () => {
    useUIStore.getState().setTheme("cozy-calm");
    expect(useUIStore.getState().state.isThemeTransitioning).toBe(true);
  });

  it("sets isThemeTransitioning = false after 500ms", () => {
    useUIStore.getState().setTheme("giggles");
    jest.advanceTimersByTime(500);
    expect(useUIStore.getState().state.isThemeTransitioning).toBe(false);
  });
});

describe("uiStore.resetTheme()", () => {
  it("returns currentTheme to default-night", () => {
    useUIStore.getState().setTheme("brave-kind");
    useUIStore.getState().resetTheme();
    expect(useUIStore.getState().state.currentTheme).toBe("default-night");
  });
});

describe("uiStore initial state", () => {
  it("starts with default-night theme", () => {
    expect(useUIStore.getState().state.currentTheme).toBe("default-night");
  });

  it("starts with isThemeTransitioning = false", () => {
    expect(useUIStore.getState().state.isThemeTransitioning).toBe(false);
  });
});
