import { render } from "@testing-library/react-native";

import NotFound from "./+not-found";

type ReactNativeModule = {
  Text: React.ComponentType<{ children: React.ReactNode }>;
};

jest.mock("expo-router", () => {
  const { Text } = jest.requireActual<ReactNativeModule>("react-native");
  return {
    Link: ({ children }: { children: React.ReactNode }) => (
      <Text>{children}</Text>
    ),
  };
});

jest.mock("@/utils/roxyMessage", () => ({
  showRoxyMessage: jest.fn(),
}));

describe("+not-found screen", () => {
  it("renders without crashing", () => {
    const { getByText } = render(<NotFound />);
    expect(getByText("🦊 Uh oh!")).toBeTruthy();
  });

  it("renders a go home link", () => {
    const { getByText } = render(<NotFound />);
    expect(getByText("Go home")).toBeTruthy();
  });
});
