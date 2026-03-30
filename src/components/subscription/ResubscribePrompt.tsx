/**
 * ResubscribePrompt — warm bottom-sheet shown when a subscription expires (Story 10.3).
 * No guilt copy, no dark patterns. Easy dismiss.
 */
import { useRouter } from "expo-router";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

export default function ResubscribePrompt({ visible, onDismiss }: Props) {
  const router = useRouter();

  function handleSeePlans() {
    onDismiss();
    void router.push("/(parent)/subscription");
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
      testID="resubscribe-modal"
    >
      <Pressable style={styles.backdrop} onPress={onDismiss} />
      <View style={styles.sheet} testID="resubscribe-prompt">
        <View style={styles.handle} />
        <Text style={styles.title}>{"Your subscription has ended."}</Text>
        <Text style={styles.body}>
          {
            "Tap below to continue your child's bedtime story journey."
          }
        </Text>
        <Pressable
          style={styles.ctaButton}
          onPress={handleSeePlans}
          testID="resubscribe-see-plans"
        >
          <Text style={styles.ctaText}>{"See Plans"}</Text>
        </Pressable>
        <Pressable
          style={styles.dismissButton}
          onPress={onDismiss}
          testID="resubscribe-dismiss"
        >
          <Text style={styles.dismissText}>{"Maybe Later"}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.5)",
    flex: 1,
  },
  body: {
    color: "#9CA3AF",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
    textAlign: "center",
  },
  ctaButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    paddingHorizontal: 40,
    paddingVertical: 14,
    width: "100%",
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  dismissButton: { alignItems: "center", marginTop: 12, paddingVertical: 8 },
  dismissText: { color: "#6B7280", fontSize: 14 },
  handle: {
    alignSelf: "center",
    backgroundColor: "#374151",
    borderRadius: 2,
    height: 4,
    marginBottom: 20,
    width: 40,
  },
  sheet: {
    backgroundColor: "#111827",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
});
