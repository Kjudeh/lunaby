import { Alert } from "react-native";

// TODO: Replace with Roxy animated message component in Story 3.x
// NEVER call Alert.alert() in child-facing UI — always use this function
export function showRoxyMessage(message: string): void {
  Alert.alert("🦊 Roxy says", message);
}
