/**
 * My Words — child's vocabulary collection screen (Story 9.5).
 */
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";

import WordCard from "@/components/words/WordCard";
import { WordCollectionService } from "@/services/WordCollectionService";
import type { WordCollectionEntry } from "@/services/WordCollectionService";
import { useProfileStore } from "@/stores";

export default function WordsScreen() {
  const { state } = useProfileStore();
  const childId = state.activeChild?.id ?? "";

  const [words, setWords] = useState<WordCollectionEntry[]>([]);
  const [loadingState, setLoadingState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setLoadingState("loading");
    try {
      const data = await WordCollectionService.getWordsForChild(childId);
      setWords(data);
      setLoadingState("success");
    } catch {
      setLoadingState("error");
    }
  }

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [childId]),
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await WordCollectionService.syncToSupabase(childId);
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  if (loadingState === "loading" && !words.length) {
    return (
      <View style={styles.center} testID="words-loading">
        <ActivityIndicator color="#A78BFA" size="large" />
      </View>
    );
  }

  if (loadingState === "error") {
    return (
      <View style={styles.center} testID="words-error">
        <Text style={styles.emptyText}>
          {"Couldn't load your words. Pull to retry."}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={words}
      testID="words-list"
      style={styles.container}
      contentContainerStyle={words.length === 0 ? styles.emptyContainer : styles.list}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <WordCard entry={item} testID={`word-card-${item.id}`} />}
      ListEmptyComponent={
        <View style={styles.empty} testID="words-empty">
          <Text style={styles.emptyIcon}>{"📖"}</Text>
          <Text style={styles.emptyTitle}>{"No words yet"}</Text>
          <Text style={styles.emptyText}>
            {"Play a story to collect some!"}
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor="#A78BFA"
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  empty: { alignItems: "center", paddingTop: 60 },
  emptyContainer: { flex: 1 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: "#9CA3AF", fontSize: 14, textAlign: "center" },
  emptyTitle: {
    color: "#F9FAFB",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 6,
  },
  list: { paddingTop: 16 },
});
