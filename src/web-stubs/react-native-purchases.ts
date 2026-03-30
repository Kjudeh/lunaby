/**
 * Web stub for react-native-purchases (RevenueCat).
 * All methods no-op or return safe empty values — purchases not supported on web.
 */

const emptyCustomerInfo = { entitlements: { active: {} } };
const emptyOfferings = { current: null, all: {} };

const Purchases = {
  configure: () => {},
  getCustomerInfo: async () => emptyCustomerInfo,
  getOfferings: async () => emptyOfferings,
  purchasePackage: async () => ({ customerInfo: emptyCustomerInfo }),
  restorePurchases: async () => emptyCustomerInfo,
};

export default Purchases;

// Re-export types as empty objects so named imports don't crash at runtime
export type CustomerInfo = typeof emptyCustomerInfo;
export type PurchasesOffering = (typeof emptyOfferings)["current"];
export type PurchasesPackage = Record<string, unknown>;
