/**
 * Manual Jest mock for react-native-purchases (RevenueCat SDK).
 * Tests that need specific behaviour should use jest.mock() + mockResolvedValue.
 */
const Purchases = {
  configure: jest.fn(),
  getCustomerInfo: jest.fn().mockResolvedValue({
    entitlements: { active: {} },
  }),
  getOfferings: jest.fn().mockResolvedValue({ current: null }),
  purchasePackage: jest.fn().mockResolvedValue({
    customerInfo: { entitlements: { active: {} } },
  }),
  restorePurchases: jest.fn().mockResolvedValue({
    entitlements: { active: {} },
  }),
};

module.exports = {
  __esModule: true,
  default: Purchases,
};
