/**
 * Web stub for expo-network.
 * Uses navigator.onLine for basic connectivity detection on web.
 */

export enum NetworkStateType {
  NONE = "NONE",
  UNKNOWN = "UNKNOWN",
  CELLULAR = "CELLULAR",
  WIFI = "WIFI",
  BLUETOOTH = "BLUETOOTH",
  ETHERNET = "ETHERNET",
  WIMAX = "WIMAX",
  VPN = "VPN",
  OTHER = "OTHER",
}

export interface NetworkState {
  type: NetworkStateType;
  isConnected: boolean;
  isInternetReachable: boolean;
}

export async function getNetworkStateAsync(): Promise<NetworkState> {
  const online =
    typeof navigator !== "undefined" ? navigator.onLine : true;
  return {
    type: online ? NetworkStateType.WIFI : NetworkStateType.NONE,
    isConnected: online,
    isInternetReachable: online,
  };
}

export async function getIpAddressAsync(): Promise<string> {
  return "0.0.0.0";
}

export async function getMacAddressAsync(): Promise<string> {
  return "00:00:00:00:00:00";
}
