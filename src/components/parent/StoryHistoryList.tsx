/**
 * StoryHistoryList — renders a paginated list of story listening sessions.
 */
import type React from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import type { CompletionStatus, StoryHistoryItem } from "@/stores/parentStore";

// ── Formatting helpers ────────────────────────────────────────────────────────

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  return mins < 1 ? "< 1 min" : `${mins} min`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatFellAsleep(second: number): string {
  if (second === 0) return "Fell asleep at the start";
  const min = Math.round(second / 60);
  return `Fell asleep at minute ${min}`;
}

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  CompletionStatus,
  { icon: string; color: string; label: string }
> = {
  finished: { icon: "✓", color: "#4ADE80", label: "Finished" },
  fell_asleep: { icon: "💤", color: "#60A5FA", label: "Fell asleep" },
  incomplete: { icon: "✗", color: "#F87171", label: "Incomplete" },
};

// ── Row ───────────────────────────────────────────────────────────────────────

function HistoryRow({ item }: { item: StoryHistoryItem }) {
  const cfg = STATUS_CONFIG[item.completionStatus];
  return (
    <View style={styles.row} testID={`history-row-${item.storyId}`}>
      <Text style={[styles.statusIcon, { color: cfg.color }]}>{cfg.icon}</Text>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.title} numberOfLines={1} testID={`history-title-${item.storyId}`}>
            {item.title}
          </Text>
          <View style={styles.langPill}>
            <Text style={styles.langText}>{item.language.toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.rowMeta}>
          <Text style={styles.meta} testID={`history-date-${item.storyId}`}>
            {formatDate(item.date)}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.meta} testID={`history-duration-${item.storyId}`}>
            {formatDuration(item.durationListenedSeconds)}
          </Text>
        </View>
        {item.completionStatus === "fell_asleep" &&
          item.fellAsleepAtSecond != null && (
            <Text
              style={styles.sleepLine}
              testID={`history-sleep-line-${item.storyId}`}
            >
              {formatFellAsleep(item.fellAsleepAtSecond)}
            </Text>
          )}
      </View>
    </View>
  );
}

// ── List ──────────────────────────────────────────────────────────────────────

interface Props {
  items: StoryHistoryItem[];
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  testID?: string;
  listHeader?: React.ReactElement | null;
}

export default function StoryHistoryList({
  items,
  hasMore,
  isLoadingMore,
  onLoadMore,
  testID,
  listHeader,
}: Props) {
  if (items.length === 0) {
    return (
      <View>
        {listHeader ?? null}
        <View style={styles.empty} testID="history-empty">
          <Text style={styles.emptyText}>
            No stories yet — check back after tonight's bedtime
          </Text>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      testID={testID ?? "story-history-list"}
      data={items}
      keyExtractor={(item: StoryHistoryItem) => item.storyId}
      renderItem={({ item }) => <HistoryRow item={item} />}
      onEndReached={hasMore ? onLoadMore : undefined}
      onEndReachedThreshold={0.3}
      ItemSeparatorComponent={() => <View style={styles.divider} />}
      ListHeaderComponent={listHeader ?? undefined}
      ListFooterComponent={
        isLoadingMore ? (
          <View style={styles.footer} testID="history-load-more-spinner">
            <ActivityIndicator color="#A78BFA" size="small" />
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  divider: { backgroundColor: "#1F2937", height: 1, marginLeft: 52 },
  empty: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  emptyText: { color: "#6B7280", fontSize: 14, textAlign: "center" },
  footer: { alignItems: "center", paddingVertical: 16 },
  langPill: {
    backgroundColor: "#1F2937",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  langText: { color: "#9CA3AF", fontSize: 10, fontWeight: "700" },
  meta: { color: "#6B7280", fontSize: 12 },
  metaDot: { color: "#374151", fontSize: 12, marginHorizontal: 4 },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowBody: { flex: 1, gap: 4 },
  rowMeta: { alignItems: "center", flexDirection: "row" },
  rowTop: { alignItems: "center", flexDirection: "row", gap: 8 },
  sleepLine: { color: "#60A5FA", fontSize: 12 },
  statusIcon: { fontSize: 18, marginTop: 2, width: 24 },
  title: { color: "#F9FAFB", flex: 1, fontSize: 14, fontWeight: "500" },
});
