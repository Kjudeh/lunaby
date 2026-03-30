import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";
import StarfieldOverlay from "@/components/story/StarfieldOverlay";
import { pickGoodnightMessage } from "@/constants/greetings";
import * as NotificationService from "@/services/NotificationService";
import * as SleepEventService from "@/services/SleepEventService";
import { evaluatePostSession } from "@/services/progression/ProgressionService";

// expo-av removed (ObjC header incompatibility with expo-modules-core v55).
// Lullaby playback is deferred to a future story when a secondary audio engine is added.

export default function CompletionScreen() {
  const { storyId, childId, storyTitle, childName, positionAtStop, duration, childLanguage } =
    useLocalSearchParams<{
      storyId: string;
      childId: string;
      storyTitle: string;
      childName: string;
      positionAtStop: string;
      duration: string;
      childLanguage: string;
    }>();

  // Pick goodnight message once on mount
  const [message] = useState(() => pickGoodnightMessage(childName ?? null));

  // ── Mount: record event, notify, run post-session progression ──────────────
  useEffect(() => {
    async function onMount() {
      const durationSec = Number(duration ?? "0");
      const positionSec = Number(positionAtStop ?? "0");
      const percentComplete = durationSec > 0
        ? Math.round((positionSec / durationSec) * 100)
        : 0;

      // 1. Write sleep event
      await SleepEventService.record({
        childId: childId ?? "",
        storyId: storyId ?? "",
        completedAt: new Date().toISOString(),
        positionAtStop: positionSec,
        duration: durationSec,
        didComplete: true,
      });

      // 2. P-5: Trigger streak + badge evaluation (non-blocking via InteractionManager)
      evaluatePostSession({
        childId: childId ?? "",
        childName: childName ?? "",
        percentComplete,
        durationSeconds: durationSec,
        childPrimaryLanguage: childLanguage ?? "en",
      });

      // 3. Parent notification
      await NotificationService.sendLocalNotification({
        title: `${childName ?? "Your child"} finished "${
          storyTitle ?? "the story"
        }" ⭐`,
        body: "Tap to open the parent dashboard",
      });
    }

    void onMount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container} testID="completion-screen">
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />

      {/* Roxy sleep animation */}
      <RoxyAvatar animation="sleep" style={styles.roxy} />

      {/* Goodnight message */}
      <Text testID="goodnight-message" style={styles.message}>
        {message}
      </Text>

      {/* Starfield with fade-to-black */}
      <StarfieldOverlay fadeStartSeconds={20} fadeDurationSeconds={10} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
  message: {
    color: "#D1D5DB",
    fontSize: 20,
    fontWeight: "500",
    marginTop: 24,
    paddingHorizontal: 32,
    textAlign: "center",
  },
  roxy: { height: 180, width: 180 },
});
