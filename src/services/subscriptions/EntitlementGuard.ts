/**
 * EntitlementGuard — checks RevenueCat entitlements before story playback (Story 10.1).
 *
 * Uses react-native-purchases (RevenueCat SDK).
 * Caches the entitlement result for 5 minutes to avoid repeated SDK calls.
 * Fail-open: network errors return `allowed: true` to prevent false locks.
 */
import Purchases, { type CustomerInfo } from "react-native-purchases";

import type { StoryMetadata } from "@/types/story";
import { useSubscriptionStore } from "@/stores/subscriptionStore";

export type PlayPermissionReason = "free" | "subscribed" | "locked";

export interface PlayPermission {
  allowed: boolean;
  reason: PlayPermissionReason;
}

const ENTITLEMENT_ID = "lunaby_premium";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface EntitlementCache {
  info: CustomerInfo;
  fetchedAt: number;
}

let _cache: EntitlementCache | null = null;

function isCacheValid(): boolean {
  return _cache !== null && Date.now() - _cache.fetchedAt < CACHE_TTL_MS;
}

/** Force-expire the cache (call after successful purchase or restore). */
export function invalidateCache(): void {
  _cache = null;
}

async function getCustomerInfoCached(): Promise<CustomerInfo | null> {
  if (isCacheValid() && _cache) return _cache.info;
  try {
    const info = await Purchases.getCustomerInfo();
    _cache = { info, fetchedAt: Date.now() };
    return info;
  } catch {
    return null; // network / SDK error → fail open
  }
}

/**
 * Check whether a story can be played.
 * - Free stories: always allowed.
 * - Premium stories: requires active `lunaby_premium` entitlement.
 * - On error: fail open (allowed).
 */
export async function checkCanPlay(
  story: Pick<StoryMetadata, "is_free">,
): Promise<PlayPermission> {
  if (story.is_free) return { allowed: true, reason: "free" };

  const info = await getCustomerInfoCached();
  if (!info) {
    // Fail open — don't lock paying customers out due to network issues
    return { allowed: true, reason: "subscribed" };
  }

  const hasEntitlement = !!info.entitlements.active[ENTITLEMENT_ID];

  // Sync global store so UI reflects current entitlement
  useSubscriptionStore.getState().setHasPremium(hasEntitlement);
  useSubscriptionStore.getState().setLastCheckedAt(Date.now());

  return {
    allowed: hasEntitlement,
    reason: hasEntitlement ? "subscribed" : "locked",
  };
}
