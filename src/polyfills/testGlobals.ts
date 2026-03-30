/**
 * Stub Jest globals so that .test.tsx files bundled by Expo Router's
 * require.context don't crash the app at startup.
 *
 * In Jest these globals are already set by the test runner, so the
 * typeof check ensures we never override the real Jest functions.
 */
const g = global as Record<string, unknown>;
const noop = () => undefined;
const noopReturn = () => noop;

if (typeof g["describe"] === "undefined") {
  g["describe"] = noop;
  g["it"] = noop;
  g["test"] = noop;
  g["beforeEach"] = noop;
  g["afterEach"] = noop;
  g["beforeAll"] = noop;
  g["afterAll"] = noop;
  g["expect"] = () => ({
    toBeTruthy: noop,
    toBeFalsy: noop,
    toBe: noop,
    toEqual: noop,
    toBeNull: noop,
    toBeUndefined: noop,
    toBeGreaterThan: noop,
    toBeLessThan: noop,
    toHaveBeenCalled: noop,
    toHaveBeenCalledWith: noop,
    toHaveBeenCalledTimes: noop,
    not: {
      toBeTruthy: noop,
      toBeFalsy: noop,
      toBe: noop,
      toEqual: noop,
      toHaveBeenCalled: noop,
    },
  });
  g["jest"] = {
    fn: noopReturn,
    mock: noop,
    clearAllMocks: noop,
    resetAllMocks: noop,
    spyOn: noopReturn,
    requireMock: noop,
    requireActual: noop,
  };
}
