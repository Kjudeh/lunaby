/**
 * Tests for EntitlementGuard (Story 10.1)
 * Uses jest.mock to stub react-native-purchases.
 */
import Purchases from "react-native-purchases";

import {
  checkCanPlay,
  invalidateCache,
} from "../EntitlementGuard";

jest.mock("react-native-purchases", () => ({
  __esModule: true,
  default: {
    getCustomerInfo: jest.fn(),
  },
}));

jest.mock("@/stores/subscriptionStore", () => ({
  useSubscriptionStore: {
    getState: () => ({
      setHasPremium: jest.fn(),
      setLastCheckedAt: jest.fn(),
    }),
  },
}));

const mockGetCustomerInfo = Purchases.getCustomerInfo as jest.Mock;

function makeCustomerInfo(hasEntitlement: boolean) {
  return {
    entitlements: {
      active: hasEntitlement ? { lunaby_premium: { isActive: true } } : {},
    },
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  invalidateCache();
});

describe("checkCanPlay — free stories", () => {
  it("returns allowed:true with reason 'free' without calling RevenueCat", async () => {
    const result = await checkCanPlay({ is_free: true });
    expect(result).toEqual({ allowed: true, reason: "free" });
    expect(mockGetCustomerInfo).not.toHaveBeenCalled();
  });
});

describe("checkCanPlay — premium stories, no subscription", () => {
  it("returns allowed:false with reason 'locked' when entitlement is absent", async () => {
    mockGetCustomerInfo.mockResolvedValueOnce(makeCustomerInfo(false));
    const result = await checkCanPlay({ is_free: false });
    expect(result).toEqual({ allowed: false, reason: "locked" });
  });
});

describe("checkCanPlay — premium stories, active subscription", () => {
  it("returns allowed:true with reason 'subscribed' when entitlement is present", async () => {
    mockGetCustomerInfo.mockResolvedValueOnce(makeCustomerInfo(true));
    const result = await checkCanPlay({ is_free: false });
    expect(result).toEqual({ allowed: true, reason: "subscribed" });
  });
});

describe("checkCanPlay — fail open on RevenueCat network error", () => {
  it("returns allowed:true when RevenueCat throws", async () => {
    mockGetCustomerInfo.mockRejectedValueOnce(new Error("Network error"));
    const result = await checkCanPlay({ is_free: false });
    expect(result).toEqual({ allowed: true, reason: "subscribed" });
  });
});

describe("checkCanPlay — 5-minute in-memory cache", () => {
  it("calls RevenueCat only once within TTL for multiple premium checks", async () => {
    mockGetCustomerInfo.mockResolvedValue(makeCustomerInfo(true));
    await checkCanPlay({ is_free: false });
    await checkCanPlay({ is_free: false });
    await checkCanPlay({ is_free: false });
    expect(mockGetCustomerInfo).toHaveBeenCalledTimes(1);
  });

  it("re-fetches after invalidateCache()", async () => {
    mockGetCustomerInfo.mockResolvedValue(makeCustomerInfo(true));
    await checkCanPlay({ is_free: false });
    invalidateCache();
    await checkCanPlay({ is_free: false });
    expect(mockGetCustomerInfo).toHaveBeenCalledTimes(2);
  });
});
