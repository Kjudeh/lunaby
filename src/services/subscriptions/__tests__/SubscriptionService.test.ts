/**
 * Tests for SubscriptionService (Story 10.2 / 10.3).
 */
import Purchases from "react-native-purchases";

import { SubscriptionService } from "../SubscriptionService";
import { invalidateCache } from "../EntitlementGuard";

jest.mock("react-native-purchases", () => ({
  __esModule: true,
  default: {
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
    getCustomerInfo: jest.fn(),
  },
}));

jest.mock("../EntitlementGuard", () => ({
  invalidateCache: jest.fn(),
}));

jest.mock("@/stores/subscriptionStore", () => ({
  useSubscriptionStore: {
    getState: () => ({
      setHasPremium: jest.fn(),
      setLastCheckedAt: jest.fn(),
    }),
  },
}));

const mockPurchases = Purchases as jest.Mocked<typeof Purchases>;
const mockInvalidateCache = invalidateCache as jest.Mock;

function makeOffering(hasPackages = true) {
  const pkg = {
    identifier: "lunaby_premium_annual",
    product: {
      identifier: "lunaby_premium_annual",
      price: 29.99,
      priceString: "$29.99",
      currencyCode: "USD",
    },
  };
  return {
    identifier: "default",
    availablePackages: hasPackages ? [pkg] : [],
    current: null,
  };
}

function makeCustomerInfo(active: boolean, productId = "lunaby_premium_annual") {
  return {
    entitlements: {
      active: active
        ? {
            lunaby_premium: {
              isActive: true,
              productIdentifier: productId,
              expirationDate: "2027-01-01T00:00:00Z",
              willRenew: true,
            },
          }
        : {},
    },
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── getOfferings ────────────────────────────────────────────────────────────

describe("getOfferings", () => {
  it("returns the current offering on success", async () => {
    const offering = makeOffering();
    (mockPurchases.getOfferings as jest.Mock).mockResolvedValueOnce({
      current: offering,
    });
    const result = await SubscriptionService.getOfferings();
    expect(result).toBe(offering);
  });

  it("returns null when current offering is absent", async () => {
    (mockPurchases.getOfferings as jest.Mock).mockResolvedValueOnce({
      current: null,
    });
    const result = await SubscriptionService.getOfferings();
    expect(result).toBeNull();
  });

  it("returns null on error", async () => {
    (mockPurchases.getOfferings as jest.Mock).mockRejectedValueOnce(
      new Error("network"),
    );
    const result = await SubscriptionService.getOfferings();
    expect(result).toBeNull();
  });
});

// ─── purchasePackage ─────────────────────────────────────────────────────────

describe("purchasePackage", () => {
  const pkg = makeOffering().availablePackages[0] as ReturnType<typeof makeOffering>["availablePackages"][0];

  it("returns success and invalidates cache on successful purchase", async () => {
    (mockPurchases.purchasePackage as jest.Mock).mockResolvedValueOnce({
      customerInfo: makeCustomerInfo(true),
    });
    const result = await SubscriptionService.purchasePackage(pkg as never);
    expect(result.success).toBe(true);
    expect(mockInvalidateCache).toHaveBeenCalledTimes(1);
  });

  it("returns success:false with error 'cancelled' when user cancels", async () => {
    (mockPurchases.purchasePackage as jest.Mock).mockRejectedValueOnce({
      userCancelled: true,
    });
    const result = await SubscriptionService.purchasePackage(pkg as never);
    expect(result.success).toBe(false);
    expect(result.error).toBe("cancelled");
  });

  it("returns success:false with error message on unexpected error", async () => {
    (mockPurchases.purchasePackage as jest.Mock).mockRejectedValueOnce(
      new Error("Billing unavailable"),
    );
    const result = await SubscriptionService.purchasePackage(pkg as never);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Billing unavailable");
  });
});

// ─── per-night cost reframe ──────────────────────────────────────────────────

describe("per-night cost reframe (inline)", () => {
  it("divides annual price by 365", () => {
    const price = 29.99;
    const perNight = price / 365;
    expect(perNight).toBeCloseTo(0.082, 2);
  });
});

// ─── restorePurchases ────────────────────────────────────────────────────────

describe("restorePurchases", () => {
  it("invalidates cache and returns customerInfo on success", async () => {
    const info = makeCustomerInfo(true);
    (mockPurchases.restorePurchases as jest.Mock).mockResolvedValueOnce(info);
    const result = await SubscriptionService.restorePurchases();
    expect(result).toBe(info);
    expect(mockInvalidateCache).toHaveBeenCalledTimes(1);
  });

  it("propagates error if restore throws", async () => {
    (mockPurchases.restorePurchases as jest.Mock).mockRejectedValueOnce(
      new Error("restore failed"),
    );
    await expect(SubscriptionService.restorePurchases()).rejects.toThrow(
      "restore failed",
    );
  });
});

// ─── getSubscriptionStatus ───────────────────────────────────────────────────

describe("getSubscriptionStatus", () => {
  it("returns active status with correct plan name and expiry", async () => {
    (mockPurchases.getCustomerInfo as jest.Mock).mockResolvedValueOnce(
      makeCustomerInfo(true, "lunaby_premium_annual"),
    );
    const status = await SubscriptionService.getSubscriptionStatus();
    expect(status.isActive).toBe(true);
    expect(status.planName).toBe("Family Dream Plan (Annual)");
    expect(status.expiresAt).toBeInstanceOf(Date);
    expect(status.willRenew).toBe(true);
  });

  it("returns inactive status when no entitlement", async () => {
    (mockPurchases.getCustomerInfo as jest.Mock).mockResolvedValueOnce(
      makeCustomerInfo(false),
    );
    const status = await SubscriptionService.getSubscriptionStatus();
    expect(status.isActive).toBe(false);
  });

  it("returns inactive status on error", async () => {
    (mockPurchases.getCustomerInfo as jest.Mock).mockRejectedValueOnce(
      new Error("network"),
    );
    const status = await SubscriptionService.getSubscriptionStatus();
    expect(status.isActive).toBe(false);
  });
});
