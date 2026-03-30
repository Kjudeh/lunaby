import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { Text } from "react-native";

import { useParentGate } from "@/hooks/useParentGate";

interface ParentGateButtonProps {
  onSuccess?: () => void;
  onFailure?: () => void;
}

export default function ParentGateButton({
  onSuccess,
  onFailure,
}: ParentGateButtonProps) {
  const { authenticate } = useParentGate();
  const router = useRouter();

  async function handlePress() {
    const granted = await authenticate();
    if (granted) {
      onSuccess?.();
      router.replace("/(parent)/dashboard");
    } else {
      onFailure?.();
      // Silent failure — do not alert or show any message
    }
  }

  return (
    <Pressable
      style={styles.button}
      onPress={handlePress}
      testID="parent-gate-button"
      accessibilityLabel="Parent controls"
      hitSlop={8}
    >
      <Text style={styles.icon}>🔒</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  icon: {
    fontSize: 20,
    opacity: 0.4, // intentionally discreet
  },
});
