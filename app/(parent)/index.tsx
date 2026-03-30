/**
 * Parent Dashboard — overview of all children's bedtime activity.
 * Requires biometric gate (handled in _layout.tsx — this screen renders after auth).
 */
import * as Network from "expo-network";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  AppState,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AppStateStatus,
} from "react-native";

import ChildCard from "@/components/parent/ChildCard";
import OfflineBanner from "@/components/parent/OfflineBanner";
import type { ChildDashboardItem } from "@/stores/parentStore";
import { useParentStore } from "@/stores/parentStore";
import { useProfileStore } from "@/stores";

const MAX_CHILDREN = 4;

function DashboardSkeleton() {
  return (
    <View testID="dashboard-skeleton">
      {[0, 1].map((i) => (
        <View key={i} style={styles.skeletonCard} />
      ))}
    </View>
  );
}

function EmptyDashboard({ onAddChild }: { onAddChild: () => void }) {
  return (
    <View style={styles.empty} testID="dashboard-empty">
      <Text style={styles.emptyTitle}>Welcome to Lunaby</Text>
      <Text style={styles.emptySubtitle}>
        Add your first child to get started
      </Text>
      <Pressable style={styles.addButton} onPress={onAddChild} testID="add-child-button">
        <Text style={styles.addButtonText}>+ Add Child</Text>
      </Pressable>
    </View>
  );
}

function ErrorBanner({ message }: { message: string | null }) {
  return (
    <View style={styles.errorBanner} testID="dashboard-error">
      <Text style={styles.errorText}>
        {message ?? "Unable to load dashboard. Try again later."}
      </Text>
    </View>
  );
}

export default function ParentDashboard() {
  const router = useRouter();
  const { state, fetchDashboard, subscribeToChildActivity, unsubscribeFromChildActivity, setOnlineState } = useParentStore();
  const { state: profileState } = useProfileStore();
  const allProfiles = profileState.allProfiles;

  useEffect(() => {
    void fetchDashboard();
    subscribeToChildActivity();

    // Network / AppState monitoring
    async function checkNetwork() {
      const net = await Network.getNetworkStateAsync();
      // P-5: isConnected alone can be true on captive portals; also check reachability
      setOnlineState((net.isConnected ?? true) && net.isInternetReachable !== false);
    }
    void checkNetwork();

    function handleAppState(nextState: AppStateStatus) {
      if (nextState === "active") {
        void checkNetwork();
        // P-6: Re-subscribe in case the Realtime channel dropped while backgrounded
        subscribeToChildActivity();
      }
    }
    const appStateSub = AppState.addEventListener("change", handleAppState);

    return () => {
      unsubscribeFromChildActivity();
      appStateSub.remove();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleChildPress(id: string) {
    void router.push({
      pathname: "/(parent)/child/[id]",
      params: { id },
    });
  }

  function handleAddChild() {
    void router.push("/(parent)/child/new");
  }

  return (
    <View style={styles.container} testID="parent-dashboard-screen">
      {/* Header */}
      <View style={styles.topBar}>
        <Text style={styles.title}>Family Dashboard</Text>
      </View>
      <OfflineBanner visible={!state.isOnline} />

      {/* 4-state loading */}
      {state.loadingState === "loading" || state.loadingState === "idle" ? (
        <DashboardSkeleton />
      ) : state.loadingState === "error" ? (
        <ErrorBanner message={state.errorMessage} />
      ) : state.children.length === 0 ? (
        <EmptyDashboard onAddChild={handleAddChild} />
      ) : (
        <FlatList
          data={state.children}
          keyExtractor={(item: ChildDashboardItem) => item.id}
          renderItem={({ item }) => (
            <ChildCard
              child={item}
              onPress={() => handleChildPress(item.id)}
            />
          )}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            allProfiles.length < MAX_CHILDREN ? (
              <Pressable
                style={styles.addButton}
                onPress={handleAddChild}
                testID="add-child-button"
              >
                <Text style={styles.addButtonText}>+ Add Child</Text>
              </Pressable>
            ) : null
          }
          testID="children-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  addButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
  },
  addButtonText: { color: "#F9FAFB", fontSize: 15, fontWeight: "600" },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  empty: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptySubtitle: { color: "#6B7280", fontSize: 14, textAlign: "center" },
  emptyTitle: {
    color: "#F9FAFB",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  errorBanner: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    margin: 16,
    padding: 16,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
  list: { paddingBottom: 24, paddingTop: 8 },
  skeletonCard: {
    backgroundColor: "#111827",
    borderRadius: 14,
    height: 100,
    marginHorizontal: 16,
    marginVertical: 6,
    opacity: 0.4,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "700",
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 8,
  },
});
