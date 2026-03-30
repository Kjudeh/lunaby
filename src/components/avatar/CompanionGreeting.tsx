/**
 * CompanionGreeting — shows Roxy's wave animation + personalised greeting text.
 * Skeleton shown while loading; animation plays once after greeting resolves.
 */
import { StyleSheet, Text, View } from "react-native";

import RoxyAvatar from "./RoxyAvatar";
import type { GreetingResult } from "@/services/companion/CompanionGreetingService";

interface CompanionGreetingProps {
  /** null = loading; undefined = error/not loaded */
  greeting: GreetingResult | null | undefined;
  testID?: string;
}

export default function CompanionGreeting({
  greeting,
  testID = "companion-greeting",
}: CompanionGreetingProps) {
  const isLoading = greeting === null;

  return (
    <View style={styles.container} testID={testID}>
      <View
        style={[styles.avatarWrap, isLoading && styles.skeleton]}
        testID="companion-avatar-wrap"
      >
        <RoxyAvatar
          animation="wave"
          autoPlay={!isLoading}
          loop={false}
          style={styles.avatar}
          testID="companion-roxy-avatar"
        />
      </View>
      <View style={styles.textWrap}>
        {isLoading ? (
          <View style={styles.skeletonText} testID="greeting-skeleton" />
        ) : greeting ? (
          <Text style={styles.greetingText} testID="greeting-text">
            {greeting.text}
          </Text>
        ) : (
          <Text style={styles.greetingText} testID="greeting-text">
            Good evening! Ready for tonight?
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { height: 120, width: 120 },
  avatarWrap: { alignItems: "center" },
  container: {
    alignItems: "center",
    paddingBottom: 16,
    paddingTop: 8,
  },
  greetingText: {
    color: "#E0E7FF",
    fontSize: 16,
    lineHeight: 22,
    marginTop: 12,
    textAlign: "center",
  },
  skeleton: { opacity: 0.3 },
  skeletonText: {
    backgroundColor: "#1F2937",
    borderRadius: 8,
    height: 20,
    marginTop: 12,
    width: 240,
  },
  textWrap: { paddingHorizontal: 24 },
});
