/**
 * Family View — bedtime sequence manager and Handoff Mode toggle.
 * Shows all children ordered by bedtime; parent can reorder with up/down buttons.
 * When only 1 child exists, prompts to add a second child.
 */
import { useRouter } from "expo-router";
import { useEffect, useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { formatBedtime } from "@/components/parent/BedtimeSlider";
import { useParentStore } from "@/stores/parentStore";

export default function FamilyScreen() {
  const router = useRouter();
  const {
    state,
    saveBedtimeOrder,
    setHandoffMode,
  } = useParentStore();

  const { children, bedtimeOrder, handoffModeEnabled, childSettings } = state;

  // P-8: Only consider settings loaded when all children have a success state
  const allSettingsLoaded = children.length > 0 && children.every(
    (c) => childSettings[c.id]?.loadingState === "success",
  );

  // Derive initial bedtime order from childSettings if store order is empty
  const orderedIds = useMemo(() => {
    if (bedtimeOrder.length > 0) return bedtimeOrder;
    if (!allSettingsLoaded) return children.map((c) => c.id);
    // Sort by bedtimeMinutes ascending once settings are available
    return [...children]
      .sort((a, b) => {
        const aMin = childSettings[a.id]?.data?.bedtimeMinutes ?? 1200;
        const bMin = childSettings[b.id]?.data?.bedtimeMinutes ?? 1200;
        return aMin - bMin;
      })
      .map((c) => c.id);
  }, [children, bedtimeOrder, childSettings, allSettingsLoaded]);

  // Seed the store order only once all settings are loaded to avoid persisting default-sorted order
  useEffect(() => {
    if (bedtimeOrder.length === 0 && allSettingsLoaded) {
      void saveBedtimeOrder(orderedIds);
    }
  }, [bedtimeOrder.length, allSettingsLoaded, orderedIds, saveBedtimeOrder]);

  function moveUp(index: number) {
    if (index === 0) return;
    const next = [...orderedIds];
    const tmp = next[index - 1]!;
    next[index - 1] = next[index]!;
    next[index] = tmp;
    void saveBedtimeOrder(next);
  }

  function moveDown(index: number) {
    if (index === orderedIds.length - 1) return;
    const next = [...orderedIds];
    const tmp = next[index + 1]!;
    next[index + 1] = next[index]!;
    next[index] = tmp;
    void saveBedtimeOrder(next);
  }

  // Single-child: prompt to add another child
  if (children.length < 2) {
    return (
      <View style={styles.container} testID="family-screen">
        <View style={styles.singleChildPrompt} testID="single-child-prompt">
          <Text style={styles.promptEmoji}>👨‍👩‍👧‍👦</Text>
          <Text style={styles.promptTitle}>Add another child</Text>
          <Text style={styles.promptBody}>
            Add another child to unlock Family View and Handoff Mode. Each
            child gets their own bedtime schedule and story library.
          </Text>
          <Pressable
            style={styles.addChildBtn}
            testID="add-child-cta"
            onPress={() => void router.push("/(parent)/child/new")}
          >
            <Text style={styles.addChildBtnText}>Add Child</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="family-screen">
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Handoff Mode toggle */}
        <View style={styles.handoffSection} testID="handoff-section">
          <View style={styles.handoffLabelWrap}>
            <Text style={styles.handoffLabel}>Handoff Mode</Text>
            <Text style={styles.handoffSubLabel}>
              Automatically switches to the next child&apos;s bedtime when a
              story ends
            </Text>
          </View>
          <Switch
            testID="handoff-mode-switch"
            value={handoffModeEnabled}
            onValueChange={(v) => void setHandoffMode(v)}
            trackColor={{ true: "#7C3AED" }}
            thumbColor="#A78BFA"
          />
        </View>

        {/* Bedtime order list */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bedtime Order</Text>
        </View>
        {orderedIds.map((childId, index) => {
          const child = children.find((c) => c.id === childId);
          if (!child) return null;
          const bedtimeMinutes =
            childSettings[childId]?.data?.bedtimeMinutes ?? 1200;
          return (
            <View
              key={childId}
              style={styles.childRow}
              testID={`child-row-${childId}`}
            >
              <Text style={styles.orderIndex}>{index + 1}</Text>
              <View style={styles.childInfo}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.childBedtime}>
                  {formatBedtime(bedtimeMinutes)}
                </Text>
              </View>
              <View style={styles.reorderBtns}>
                <Pressable
                  style={[styles.reorderBtn, index === 0 && styles.reorderBtnDisabled]}
                  onPress={() => moveUp(index)}
                  disabled={index === 0}
                  testID={`move-up-${childId}`}
                >
                  <Text style={styles.reorderBtnText}>▲</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.reorderBtn,
                    index === orderedIds.length - 1 && styles.reorderBtnDisabled,
                  ]}
                  onPress={() => moveDown(index)}
                  disabled={index === orderedIds.length - 1}
                  testID={`move-down-${childId}`}
                >
                  <Text style={styles.reorderBtnText}>▼</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  addChildBtn: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 16,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  addChildBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  childBedtime: { color: "#9CA3AF", fontSize: 12, marginTop: 2 },
  childInfo: { flex: 1, paddingHorizontal: 12 },
  childName: { color: "#E0E7FF", fontSize: 15, fontWeight: "600" },
  childRow: {
    alignItems: "center",
    borderBottomColor: "#1F2937",
    borderBottomWidth: 1,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  handoffLabel: { color: "#E0E7FF", fontSize: 15, fontWeight: "600" },
  handoffLabelWrap: { flex: 1 },
  handoffSection: {
    alignItems: "center",
    borderBottomColor: "#1F2937",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  handoffSubLabel: { color: "#6B7280", fontSize: 12, marginTop: 2 },
  orderIndex: { color: "#6B7280", fontSize: 16, minWidth: 20 },
  promptBody: {
    color: "#9CA3AF",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  promptEmoji: { fontSize: 56, marginBottom: 16 },
  promptTitle: {
    color: "#E0E7FF",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 12,
  },
  reorderBtn: {
    alignItems: "center",
    backgroundColor: "#1F2937",
    borderRadius: 6,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  reorderBtnDisabled: { opacity: 0.3 },
  reorderBtnText: { color: "#9CA3AF", fontSize: 12 },
  reorderBtns: { flexDirection: "row", gap: 6 },
  scroll: { paddingBottom: 40 },
  sectionHeader: {
    borderBottomColor: "#1F2937",
    borderBottomWidth: 1,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sectionTitle: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  singleChildPrompt: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
});
