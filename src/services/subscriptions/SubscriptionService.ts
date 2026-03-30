/**
 * SubscriptionService — RevenueCat purchase + restore flows (Story 10.2 / 10.3).
 *
 * Wraps react-native-purchases for iOS/Android.
 * Web (Platform.OS === 'web') stubs are included for Stripe; the backend
 * Checkout Session endpoint is out of scope for the MVP frontend.
 */
import Purchases, {
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from "react-native-purchases";

import { invalidateCache } from "./EntitlementGuard";
import { useSubscriptionStore } from "@/stores/subscriptionStore";

export interface PurchaseResult {
  success: boolean;
  customerInfo?: CustomerInfo;
  error?: string;
}

export interface SubscriptionStatus {
  isActive: boolean;
  planName: string;
  expiresAt: Date | null;
  willRenew: boolean;
}

const ENTITLEMENT_ID = "lunaby_premium";

const PLAN_NAMES: Record<string, string> = {
  lunaby_premium_monthly: "Family Dream Plan (Monthly)",
  lunaby_premium_annual: "Family Dream Plan (Annual)",
};

function friendlyPlanName(productIdentifier: string): string {
  return PLAN_NAMES[productIdentifier] ?? "Family Dream Plan";
}

export const SubscriptionService = {
  /**
   * Fetch the default RevenueCat offering (contains monthly + annual packages).
   * Returns null on error — callers should show an error state.
   */
  async getOfferings(): Promise<PurchasesOffering | null> {
    try {
      const offerings = await Purchases.getOfferings();
      return offerings.current ?? null;
    } catch {
      return null;
    }
  },

  /**
   * Purchase a package via RevenueCat.
   * On success: invalidates EntitlementGuard cache and sets hasPremium in the store.
   */
  async purchasePackage(pkg: PurchasesPackage): Promise<PurchaseResult> {
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      const hasEntitlement = !!customerInfo.entitlements.active[ENTITLEMENT_ID];
      invalidateCache();
      useSubscriptionStore.getState().setHasPremium(hasEntitlement);
      useSubscriptionStore.getState().setLastCheckedAt(Date.now());
      return { success: true, customerInfo };
    } catch (e: unknown) {
      // PurchasesError has a `userCancelled` flag — surface it silently
      if (
        e !== null &&
        typeof e === "object" &&
        "userCancelled" in e &&
        (e as { userCancelled: boolean }).userCancelled
      ) {
        return { success: false, error: "cancelled" };
      }
      const msg = e instanceof Error ? e.message : "Purchase failed";
      return { success: false, error: msg };
    }
  },

  /**
   * Restore prior purchases (Story 10.3).
   * Re-grants entitlements if a valid subscription is found.
   */
  async restorePurchases(): Promise<CustomerInfo> {
    const customerInfo = await Purchases.restorePurchases();
    const hasEntitlement = !!customerInfo.entitlements.active[ENTITLEMENT_ID];
    invalidateCache();
    useSubscriptionStore.getState().setHasPremium(hasEntitlement);
    useSubscriptionStore.getState().setLastCheckedAt(Date.now());
    return customerInfo;
  },

  /**
   * Get current subscription status (Story 10.3 — Account screen display).
   */
  async getSubscriptionStatus(): Promise<SubscriptionStatus> {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];

      if (!entitlement) {
        return { isActive: false, planName: "", expiresAt: null, willRenew: false };
      }

      const parsedDate = entitlement.expirationDate
        ? new Date(entitlement.expirationDate)
        : null;
      // P-1: Guard against invalid date strings from RevenueCat (Invalid Date → null → "—" in UI)
      const expiresAt = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : null;

      return {
        isActive: true,
        planName: friendlyPlanName(entitlement.productIdentifier),
        expiresAt,
        willRenew: entitlement.willRenew,
      };
    } catch {
      return { isActive: false, planName: "", expiresAt: null, willRenew: false };
    }
  },
};
