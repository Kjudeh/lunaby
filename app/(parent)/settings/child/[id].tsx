/**
 * Per-child settings screen (Story 5.3 — storage section).
 * Will be extended in Epic 6 with mood toggles, language, bedtime, etc.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  clearAllDownloads,
  getStorageUsageMB,
} from "@/services/download/StorageManager";

export default function ChildSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [storageUsageMB, setStorageUsageMB] = useState<number | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  async function fetchStorageUsage() {
    const mb = await getStorageUsageMB();
    setStorageUsageMB(mb);
  }

  useEffect(() => {
    void fetchStorageUsage();
  }, []);

  async function handleClearPress() {
    // P-10: Use already-loaded storageUsageMB — avoids double measurement
    const mbToFree = (storageUsageMB ?? 0).toFixed(1);

    Alert.alert(
      "Clear All Downloads",
      `This will free ${mbToFree} MB of storage. Stories will re-download automatically on WiFi.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            setIsClearing(true);
            try {
              await clearAllDownloads(id ?? "");
              await fetchStorageUsage();
            } finally {
              setIsClearing(false);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.container} testID="child-settings-screen">
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>←</Text>
      </Pressable>

      <Text style={styles.heading}>Child Settings</Text>

      {/* Storage section (Story 5.3) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Storage</Text>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Lunaby Storage</Text>
          {storageUsageMB === null ? (
            <ActivityIndicator
              color="#A78BFA"
              size="small"
              testID="storage-loading"
            />
          ) : (
            <Text style={styles.rowValue} testID="storage-usage-text">
              {storageUsageMB.toFixed(1)} MB used
            </Text>
          )}
        </View>

        <Pressable
          style={[styles.clearButton, isClearing && styles.clearButtonDisabled]}
          onPress={() => void handleClearPress()}
          disabled={isClearing}
          testID="clear-downloads-button"
        >
          {isClearing ? (
            <ActivityIndicator color="#F9FAFB" size="small" />
          ) : (
            <Text style={styles.clearButtonText}>Clear All Downloads</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backButton: {
    left: 16,
    padding: 8,
    position: "absolute",
    top: 48,
    zIndex: 10,
  },
  backText: { color: "#F9FAFB", fontSize: 24 },
  clearButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 8,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  clearButtonDisabled: { opacity: 0.5 },
  clearButtonText: { color: "#F9FAFB", fontSize: 15, fontWeight: "600" },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  heading: {
    color: "#F9FAFB",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 24,
    marginTop: 80,
    paddingHorizontal: 16,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  rowLabel: { color: "#F9FAFB", fontSize: 15 },
  rowValue: { color: "#9CA3AF", fontSize: 14 },
  section: {
    backgroundColor: "#111827",
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
  },
  sectionTitle: {
    color: "#A78BFA",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 12,
    textTransform: "uppercase",
  },
});
