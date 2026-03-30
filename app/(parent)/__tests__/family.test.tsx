import { render, fireEvent, act } from "@testing-library/react-native";

jest.mock("@/components/parent/BedtimeSlider", () => ({
  formatBedtime: (mins: number) => `${Math.floor(mins / 60) % 12 || 12}:00 PM`,
}));

const mockSaveBedtimeOrder = jest.fn().mockResolvedValue(undefined);
const mockSetHandoffMode = jest.fn().mockResolvedValue(undefined);

const mockState = {
  current: {
    children: [] as Array<{ id: string; name: string }>,
    bedtimeOrder: [] as string[],
    handoffModeEnabled: false,
    childSettings: {} as Record<string, { data: { bedtimeMinutes: number } | null }>,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockState.current,
    saveBedtimeOrder: mockSaveBedtimeOrder,
    setHandoffMode: mockSetHandoffMode,
  })),
}));

import FamilyScreen from "../family";
import { useParentStore } from "@/stores/parentStore";

const TWO_CHILDREN = [
  { id: "child-1", name: "Emma" },
  { id: "child-2", name: "Noah" },
];

function baseReturn(overrides?: Partial<typeof mockState.current>) {
  return {
    state: { ...mockState.current, ...overrides },
    saveBedtimeOrder: mockSaveBedtimeOrder,
    setHandoffMode: mockSetHandoffMode,
  };
}

describe("FamilyScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.current = {
      children: [],
      bedtimeOrder: [],
      handoffModeEnabled: false,
      childSettings: {},
    };
    (useParentStore as jest.Mock).mockReturnValue(baseReturn());
  });

  it("renders with correct testID", () => {
    const { getByTestId } = render(<FamilyScreen />);
    expect(getByTestId("family-screen")).toBeTruthy();
  });

  it("shows single-child prompt when fewer than 2 children", () => {
    const { getByTestId } = render(<FamilyScreen />);
    expect(getByTestId("single-child-prompt")).toBeTruthy();
    expect(getByTestId("add-child-cta")).toBeTruthy();
  });

  it("shows handoff section for 2+ children", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    expect(getByTestId("handoff-section")).toBeTruthy();
    expect(getByTestId("handoff-mode-switch")).toBeTruthy();
  });

  it("renders child rows for each child in bedtime order", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId, getByText } = render(<FamilyScreen />);
    expect(getByTestId("child-row-child-1")).toBeTruthy();
    expect(getByTestId("child-row-child-2")).toBeTruthy();
    expect(getByText("Emma")).toBeTruthy();
    expect(getByText("Noah")).toBeTruthy();
  });

  it("renders move-up and move-down buttons per child", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    expect(getByTestId("move-up-child-1")).toBeTruthy();
    expect(getByTestId("move-down-child-1")).toBeTruthy();
    expect(getByTestId("move-up-child-2")).toBeTruthy();
    expect(getByTestId("move-down-child-2")).toBeTruthy();
  });

  it("calls saveBedtimeOrder with swapped order on move-down", async () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("move-down-child-1"));
    });
    expect(mockSaveBedtimeOrder).toHaveBeenCalledWith(["child-2", "child-1"]);
  });

  it("calls saveBedtimeOrder with swapped order on move-up", async () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("move-up-child-2"));
    });
    expect(mockSaveBedtimeOrder).toHaveBeenCalledWith(["child-2", "child-1"]);
  });

  it("calls setHandoffMode when toggling switch", async () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
        handoffModeEnabled: false,
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    await act(async () => {
      fireEvent(getByTestId("handoff-mode-switch"), "valueChange", true);
    });
    expect(mockSetHandoffMode).toHaveBeenCalledWith(true);
  });

  it("does not call saveBedtimeOrder from move-up on first child", async () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: TWO_CHILDREN,
        bedtimeOrder: ["child-1", "child-2"],
      }),
    );
    const { getByTestId } = render(<FamilyScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("move-up-child-1"));
    });
    // No reorder call — already at top
    expect(mockSaveBedtimeOrder).not.toHaveBeenCalledWith(
      expect.arrayContaining(["child-2"]),
    );
  });

  it("shows single-child prompt when 1 child present", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        children: [{ id: "child-1", name: "Emma" }],
        bedtimeOrder: [],
      }),
    );
    const { getByTestId, queryByTestId } = render(<FamilyScreen />);
    expect(getByTestId("single-child-prompt")).toBeTruthy();
    expect(queryByTestId("handoff-section")).toBeNull();
  });
});
