/**
 * ParentGateButton tests
 * - onSuccess called when authenticate() resolves true
 * - onFailure called when authenticate() resolves false
 * - No error/alert shown when auth fails
 */

const mockAuthenticate = jest.fn();
jest.mock("@/hooks/useParentGate", () => ({
  useParentGate: () => ({ authenticate: mockAuthenticate }),
}));

// Prevent real navigation
const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";
import { Alert } from "react-native";

import ParentGateButton from "./ParentGateButton";

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ParentGateButton", () => {
  it("calls onSuccess and navigates when authenticate resolves true", async () => {
    mockAuthenticate.mockResolvedValue(true);
    const onSuccess = jest.fn();

    const { getByTestId } = render(<ParentGateButton onSuccess={onSuccess} />);
    fireEvent.press(getByTestId("parent-gate-button"));

    await new Promise((r) => setTimeout(r, 0)); // flush microtasks

    expect(mockAuthenticate).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(parent)/dashboard");
  });

  it("calls onFailure and does nothing else when authenticate resolves false", async () => {
    mockAuthenticate.mockResolvedValue(false);
    const onFailure = jest.fn();

    const { getByTestId } = render(<ParentGateButton onFailure={onFailure} />);
    fireEvent.press(getByTestId("parent-gate-button"));

    await new Promise((r) => setTimeout(r, 0));

    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("shows no alert when auth fails", async () => {
    mockAuthenticate.mockResolvedValue(false);

    const { getByTestId } = render(<ParentGateButton />);
    fireEvent.press(getByTestId("parent-gate-button"));

    await new Promise((r) => setTimeout(r, 0));

    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
