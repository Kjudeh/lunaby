/**
 * Minimal ambient type declarations for react-native-purchases.
 * These types cover the surface area used by EntitlementGuard and SubscriptionService.
 * Replace with the official @types/react-native-purchases if/when available.
 */
declare module "react-native-purchases" {
  export interface EntitlementInfo {
    isActive: boolean;
    productIdentifier: string;
    expirationDate: string | null;
    willRenew: boolean;
  }

  export interface EntitlementInfos {
    active: Record<string, EntitlementInfo>;
  }

  export interface CustomerInfo {
    entitlements: EntitlementInfos;
  }

  export interface PurchasesProduct {
    identifier: string;
    price: number;
    priceString: string;
    currencyCode: string;
  }

  export interface PurchasesPackage {
    identifier: string;
    product: PurchasesProduct;
  }

  export interface PurchasesOffering {
    identifier: string;
    availablePackages: PurchasesPackage[];
  }

  export interface PurchasesOfferings {
    current: PurchasesOffering | null;
  }

  export interface PurchaseResult {
    customerInfo: CustomerInfo;
  }

  export interface PurchasesError {
    userCancelled: boolean;
    message: string;
  }

  interface PurchasesStatic {
    configure(options: { apiKey: string }): void;
    getCustomerInfo(): Promise<CustomerInfo>;
    getOfferings(): Promise<PurchasesOfferings>;
    purchasePackage(pkg: PurchasesPackage): Promise<PurchaseResult>;
    restorePurchases(): Promise<CustomerInfo>;
  }

  const Purchases: PurchasesStatic;
  export default Purchases;
}
