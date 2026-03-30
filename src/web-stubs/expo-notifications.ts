/**
 * Web stub for expo-notifications.
 * Provides no-op implementations for all notification APIs on web.
 * The browser Notifications API is deliberately not used here — the app's
 * notification flows are native-only and should silently skip on web.
 */

export interface Subscription {
  remove: () => void;
}

export interface NotificationResponse {
  notification: { request: { content: { data: Record<string, unknown> } } };
  actionIdentifier: string;
}

export interface ExpoPushToken {
  type: "expo";
  data: string;
}

export type AndroidImportance = 0 | 1 | 2 | 3 | 4 | 5;
export const AndroidImportance = {
  UNKNOWN: 0 as AndroidImportance,
  UNSPECIFIED: 1 as AndroidImportance,
  NONE: 2 as AndroidImportance,
  MIN: 3 as AndroidImportance,
  LOW: 4 as AndroidImportance,
  DEFAULT: 3 as AndroidImportance,
  HIGH: 4 as AndroidImportance,
  MAX: 5 as AndroidImportance,
};

export function setNotificationHandler(_handler: unknown): void {}

export async function requestPermissionsAsync(): Promise<{ status: string; granted: boolean }> {
  return { status: "denied", granted: false };
}

export async function getPermissionsAsync(): Promise<{ status: string; granted: boolean }> {
  return { status: "denied", granted: false };
}

export async function getExpoPushTokenAsync(
  _options?: unknown,
): Promise<ExpoPushToken> {
  return { type: "expo", data: "web-stub-token" };
}

export async function scheduleNotificationAsync(
  _request: unknown,
): Promise<string> {
  return "web-stub-id";
}

export async function cancelScheduledNotificationAsync(
  _id: string,
): Promise<void> {}

export async function cancelAllScheduledNotificationsAsync(): Promise<void> {}

export async function setNotificationChannelAsync(
  _channelId: string,
  _channel: unknown,
): Promise<null> {
  return null;
}

export function addPushTokenListener(
  _listener: (token: ExpoPushToken) => void,
): Subscription {
  return { remove: () => {} };
}

export function addNotificationReceivedListener(
  _listener: (notification: unknown) => void,
): Subscription {
  return { remove: () => {} };
}

export function addNotificationResponseReceivedListener(
  _listener: (response: NotificationResponse) => void,
): Subscription {
  return { remove: () => {} };
}

export function removeNotificationSubscription(_sub: Subscription): void {}

export async function getBadgeCountAsync(): Promise<number> {
  return 0;
}

export async function setBadgeCountAsync(_count: number): Promise<boolean> {
  return false;
}

export async function dismissAllNotificationsAsync(): Promise<void> {}
