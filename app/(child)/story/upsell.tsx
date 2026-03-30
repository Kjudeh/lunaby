/**
 * Upsell screen — shown when a child taps a locked premium story (Story 10.1).
 * No dark patterns: no countdowns, no guilt copy, easy dismiss.
 */
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function UpsellScreen() {
  const router = useRouter();
  const { storyId, storyTitle, coverUrl } = useLocalSearchParams<{
    storyId: string;
    storyTitle: string;
    coverUrl: string;
  }>();

  function handleSubscribe() {
    void router.push("/(parent)/subscription");
  }

  function handleDismiss() {
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} testID="upsell-screen">
      {/* Story preview */}
      {coverUrl ? (
        <Image
          source={{ uri: coverUrl }}
          style={styles.cover}
          contentFit="cover"
          testID="upsell-cover"
        />
      ) : (
        <View style={styles.coverPlaceholder} testID="upsell-cover-placeholder" />
      )}

      <View style={styles.body}>
        <Text style={styles.title} testID="upsell-story-title">
          {storyTitle ?? storyId}
        </Text>

        <Text style={styles.message} testID="upsell-message">
          {"This is a premium story. Unlock the full Lunaby library to listen."}
        </Text>

        <Pressable
          style={styles.ctaButton}
          onPress={handleSubscribe}
          testID="upsell-subscribe-button"
        >
          <Text style={styles.ctaText}>{"Unlock All Stories"}</Text>
        </Pressable>

        <Pressable
          style={styles.dismissButton}
          onPress={handleDismiss}
          testID="upsell-dismiss-button"
        >
          <Text style={styles.dismissText}>{"Maybe Later"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", flex: 1, padding: 24 },
  container: {
    backgroundColor: "#0B0E1A",
    flex: 1,
  },
  cover: { height: 220, width: "100%" },
  coverPlaceholder: {
    backgroundColor: "#1A1D2E",
    height: 220,
    width: "100%",
  },
  ctaButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    marginTop: 24,
    paddingHorizontal: 40,
    paddingVertical: 16,
    width: "100%",
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  dismissButton: { marginTop: 16, paddingVertical: 8 },
  dismissText: { color: "#6B7280", fontSize: 14 },
  message: {
    color: "#9CA3AF",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 12,
    textAlign: "center",
  },
  title: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center",
  },
});
