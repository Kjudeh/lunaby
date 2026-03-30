import { Pressable, StyleSheet, Text, View } from "react-native";

import type { ApprovalQueueItem } from "@/stores/parentStore";

interface ApprovalQueueProps {
  items: ApprovalQueueItem[];
  onApprove: (storyId: string) => void;
  onReject: (storyId: string) => void;
}

export default function ApprovalQueue({
  items,
  onApprove,
  onReject,
}: ApprovalQueueProps) {
  if (items.length === 0) {
    return (
      <View style={styles.empty} testID="approval-queue-empty">
        <Text style={styles.emptyText}>No stories waiting for approval</Text>
      </View>
    );
  }

  return (
    <View testID="approval-queue">
      {items.map((item) => (
        <View key={item.storyId} style={styles.card} testID={`approval-item-${item.storyId}`}>
          <View style={styles.cardBody}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.meta}>
              {item.mood.replace(/_/g, " ")} · {item.ageBand}
            </Text>
          </View>
          <View style={styles.actions}>
            <Pressable
              style={styles.approveBtn}
              onPress={() => onApprove(item.storyId)}
              testID={`approve-btn-${item.storyId}`}
              accessibilityRole="button"
            >
              <Text style={styles.approveBtnText}>Approve</Text>
            </Pressable>
            <Pressable
              style={styles.rejectBtn}
              onPress={() => onReject(item.storyId)}
              testID={`reject-btn-${item.storyId}`}
              accessibilityRole="button"
            >
              <Text style={styles.rejectBtnText}>Reject</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  approveBtn: {
    backgroundColor: "#4C1D95",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  approveBtnText: { color: "#DDD6FE", fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: "#1F2937",
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 12,
  },
  cardBody: { flex: 1 },
  empty: { alignItems: "center", padding: 20 },
  emptyText: { color: "#6B7280", fontSize: 14 },
  meta: { color: "#9CA3AF", fontSize: 12, marginTop: 2 },
  rejectBtn: {
    backgroundColor: "#374151",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  rejectBtnText: { color: "#9CA3AF", fontSize: 13 },
  title: { color: "#F9FAFB", fontSize: 14, fontWeight: "500" },
});
