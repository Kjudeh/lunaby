/**
 * Sleep Insights tab — per-child sleep patterns and story recommendations.
 */
import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import SleepChart from "@/components/parent/SleepChart";
import { MIN_INSIGHTS_EVENTS, useParentStore } from "@/stores/parentStore";
import { useProfileStore } from "@/stores";

function SkeletonRow() {
  return <View style={styles.skeletonRow} />;
}

function InsightsSkeleton() {
  return (
    <View testID="insights-skeleton">
      {[0, 1, 2].map((i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  );
}

export default function ChildSleepScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const childId = id ?? "";

  const { state, computeSleepInsights } = useParentStore();
  const { state: profileState } = useProfileStore();

  const childName =
    profileState.allProfiles.find((p) => p.id === childId)?.name ??
    "this child";

  const insightsSlice = state.sleepInsights[childId];
  const loadingState = insightsSlice?.loadingState ?? "idle";
  const insightsData = insightsSlice?.data ?? null;

  useEffect(() => {
    void computeSleepInsights(childId);
  }, [childId, computeSleepInsights]);

  const isInitialLoad =
    loadingState === "loading" || loadingState === "idle";

  return (
    <ScrollView
      style={styles.container}
      testID="child-sleep-screen"
      contentContainerStyle={styles.content}
    >
      {isInitialLoad ? (
        <InsightsSkeleton />
      ) : loadingState === "error" ? (
        <View style={styles.errorBanner} testID="insights-error">
          <Text style={styles.errorText}>
            We couldn&apos;t load sleep insights right now. Try again later.
          </Text>
        </View>
      ) : loadingState === "insufficient" ? (
        <View style={styles.insufficientCard} testID="insights-insufficient">
          <Text style={styles.moonEmoji}>🌙</Text>
          <Text style={styles.insufficientTitle}>
            Almost there, {childName}!
          </Text>
          <Text style={styles.insufficientBody}>
            We need a few more bedtime nights to build {childName}&apos;s sleep
            pattern. Keep it up!
          </Text>
          <Text style={styles.progressText} testID="insights-progress">
            {insightsSlice?.data?.sleepEventCount ?? 0} / {MIN_INSIGHTS_EVENTS}{" "}
            nights recorded
          </Text>
        </View>
      ) : insightsData ? (
        <>
          <SleepChart data={insightsData} childName={childName} />
          {insightsData.tonightSuggestion && (
            <View style={styles.suggestionCard} testID="suggestion-card">
              <Text style={styles.suggestionLabel}>Tonight&apos;s pick</Text>
              <Text
                style={styles.suggestionTitle}
                testID="suggestion-title"
              >
                {insightsData.tonightSuggestion.title}
              </Text>
              <Text style={styles.suggestionMood}>
                {insightsData.tonightSuggestion.mood.replace(/_/g, " ")}
              </Text>
              <TouchableOpacity
                style={styles.ctaButton}
                testID="suggestion-cta"
                accessibilityRole="button"
              >
                <Text style={styles.ctaText}>Start tonight</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  content: { paddingBottom: 32 },
  ctaButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 10,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  ctaText: { color: "#FFF", fontWeight: "700", textAlign: "center" },
  errorBanner: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    margin: 16,
    padding: 16,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
  insufficientBody: {
    color: "#9CA3AF",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
  },
  insufficientCard: {
    alignItems: "center",
    margin: 16,
    paddingVertical: 32,
  },
  insufficientTitle: {
    color: "#E0E7FF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 12,
    textAlign: "center",
  },
  moonEmoji: { fontSize: 48 },
  progressText: {
    color: "#7C3AED",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
  },
  skeletonRow: {
    backgroundColor: "#111827",
    borderRadius: 8,
    height: 56,
    marginHorizontal: 16,
    marginVertical: 4,
    opacity: 0.5,
  },
  suggestionCard: {
    backgroundColor: "#1E1B4B",
    borderRadius: 12,
    margin: 16,
    marginTop: 0,
    padding: 16,
  },
  suggestionLabel: {
    color: "#A5B4FC",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  suggestionMood: { color: "#9CA3AF", fontSize: 12, marginTop: 2 },
  suggestionTitle: {
    color: "#E0E7FF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 6,
  },
});
