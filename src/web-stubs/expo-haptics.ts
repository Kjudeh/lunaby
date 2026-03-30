/**
 * Web stub for expo-haptics.
 * Haptic feedback is not available in browsers — all calls are no-ops.
 */

export enum ImpactFeedbackStyle {
  Light = "light",
  Medium = "medium",
  Heavy = "heavy",
}

export enum NotificationFeedbackType {
  Success = "success",
  Warning = "warning",
  Error = "error",
}

export async function impactAsync(
  _style: ImpactFeedbackStyle = ImpactFeedbackStyle.Medium,
): Promise<void> {}

export async function notificationAsync(
  _type: NotificationFeedbackType = NotificationFeedbackType.Success,
): Promise<void> {}

export async function selectionAsync(): Promise<void> {}
