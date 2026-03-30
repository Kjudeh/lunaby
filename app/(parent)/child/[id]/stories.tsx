/**
 * Stories tab — library controls (mood toggles + approval mode) + story history.
 */
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import ApprovalQueue from "@/components/parent/ApprovalQueue";
import MoodToggle from "@/components/parent/MoodToggle";
import StoryHistoryList from "@/components/parent/StoryHistoryList";
import { MOODS } from "@/constants/moods";
import type { StoryMood } from "@/constants/moods";
import type { ApprovalMode } from "@/stores/parentStore";
import { useParentStore } from "@/stores/parentStore";
import { useProfileStore } from "@/stores";

const APPROVAL_OPTIONS: { value: ApprovalMode; label: string }[] = [
  { value: "all", label: "All available" },
  { value: "approve_each", label: "I approve each" },
  { value: "curated", label: "Curated only" },
];

function SkeletonRow() {
  return <View style={styles.skeletonRow} />;
}

function HistorySkeleton() {
  return (
    <View testID="history-skeleton">
      {[0, 1, 2].map((i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  );
}

export default function ChildStoriesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const childId = id ?? "";

  const {
    state,
    fetchStoryHistory,
    fetchChildLibrarySettings,
    updateChildMoods,
    updateApprovalMode,
    approveStory,
    rejectStory,
  } = useParentStore();
  const { state: profileState } = useProfileStore();

  const childName =
    profileState.allProfiles.find((p) => p.id === childId)?.name ??
    "this child";

  // History state
  const historySlice = state.storyHistory[childId];
  const items = historySlice?.items ?? [];
  const hasMore = historySlice?.hasMore ?? false;
  const loadingState = historySlice?.loadingState ?? "idle";

  // Library settings state
  const settings = state.librarySettings[childId];
  const enabledMoods = settings?.enabledMoods ?? MOODS.map((m) => m.id);
  const approvalMode = settings?.approvalMode ?? "all";
  const approvalQueue = settings?.approvalQueue ?? [];
  const settingsLoading = settings?.loadingState ?? "idle";

  // Track which mood is currently being saved
  const [updatingMood, setUpdatingMood] = useState<StoryMood | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Page ref for load-more
  const pageRef = useRef(0);

  useEffect(() => {
    pageRef.current = 0;
    void fetchStoryHistory(childId, 0);
    void fetchChildLibrarySettings(childId);
  }, [childId, fetchStoryHistory, fetchChildLibrarySettings]);

  async function handleMoodToggle(mood: StoryMood, enabled: boolean) {
    setUpdatingMood(mood);
    setSettingsError(null);
    const newMoods = enabled
      ? [...enabledMoods, mood]
      : enabledMoods.filter((m) => m !== mood);
    const result = await updateChildMoods(childId, newMoods);
    if (!result.success) {
      setSettingsError(result.error ?? "Couldn't save — please try again.");
    }
    setUpdatingMood(null);
  }

  async function handleApprovalModeChange(mode: ApprovalMode) {
    const result = await updateApprovalMode(childId, mode);
    if (!result.success) {
      setSettingsError(result.error ?? "Couldn't save — please try again.");
    }
  }

  function handleLoadMore() {
    if (!hasMore || loadingState === "loading") return;
    pageRef.current += 1;
    void fetchStoryHistory(childId, pageRef.current);
  }

  const isInitialLoad =
    loadingState === "loading" || loadingState === "idle";
  const isLoadingMore = loadingState === "loading" && items.length > 0;

  const libraryHeader = (
    <View testID="library-settings-section">
      {/* Mood toggles */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Story Moods</Text>
      </View>
      {settingsLoading === "error" && (
        <Text style={styles.settingsError} testID="settings-error">
          Couldn&apos;t load library settings. Pull to refresh.
        </Text>
      )}
      {settingsError && (
        <Text style={styles.settingsError} testID="mood-save-error">
          {settingsError}
        </Text>
      )}
      {MOODS.map((m) => (
        <MoodToggle
          key={m.id}
          mood={m.id}
          enabled={enabledMoods.includes(m.id)}
          onToggle={handleMoodToggle}
          isUpdating={updatingMood === m.id}
        />
      ))}

      {/* Approval mode selector */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Story Approval</Text>
      </View>
      <View style={styles.approvalOptions} testID="approval-mode-selector">
        {APPROVAL_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            style={[
              styles.approvalOption,
              approvalMode === opt.value && styles.approvalOptionActive,
            ]}
            onPress={() => void handleApprovalModeChange(opt.value)}
            testID={`approval-option-${opt.value}`}
          >
            <Text
              style={[
                styles.approvalOptionText,
                approvalMode === opt.value && styles.approvalOptionTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Approval queue */}
      {approvalMode === "approve_each" && (
        <View testID="approval-queue-section">
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Approval Queue</Text>
          </View>
          <ApprovalQueue
            items={approvalQueue}
            onApprove={(storyId) => void approveStory(childId, storyId)}
            onReject={(storyId) => void rejectStory(childId, storyId)}
          />
        </View>
      )}

      {approvalMode === "curated" && (
        <View style={styles.curatedPlaceholder} testID="curated-placeholder">
          <Text style={styles.curatedText}>Curated list coming soon</Text>
        </View>
      )}

      {/* History section header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Story History</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container} testID="child-stories-screen">
      {isInitialLoad && items.length === 0 ? (
        <ScrollView>
          {libraryHeader}
          <HistorySkeleton />
        </ScrollView>
      ) : loadingState === "error" ? (
        <ScrollView>
          {libraryHeader}
          <View style={styles.errorBanner} testID="history-error">
            <Text style={styles.errorText}>
              {`We couldn't load ${childName}'s story history. Please try again.`}
            </Text>
          </View>
        </ScrollView>
      ) : (
        <StoryHistoryList
          items={items}
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          onLoadMore={handleLoadMore}
          listHeader={libraryHeader}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  approvalOption: {
    borderColor: "#374151",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 8,
  },
  approvalOptionActive: { backgroundColor: "#4C1D95", borderColor: "#7C3AED" },
  approvalOptionText: { color: "#9CA3AF", fontSize: 12, textAlign: "center" },
  approvalOptionTextActive: { color: "#DDD6FE", fontWeight: "600" },
  approvalOptions: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  curatedPlaceholder: { alignItems: "center", padding: 16 },
  curatedText: { color: "#6B7280", fontSize: 13, fontStyle: "italic" },
  errorBanner: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    margin: 16,
    padding: 16,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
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
  settingsError: {
    color: "#FCA5A5",
    fontSize: 13,
    marginHorizontal: 16,
    marginVertical: 6,
  },
  skeletonRow: {
    backgroundColor: "#111827",
    borderRadius: 8,
    height: 56,
    marginHorizontal: 16,
    marginVertical: 4,
    opacity: 0.5,
  },
});
