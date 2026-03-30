import * as FileSystem from "expo-file-system/legacy";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface Props {
  storyId: string;
  style?: object;
}

type IllustrationState = "loading" | "ready" | "error";

export default function StoryIllustration({ storyId, style }: Props) {
  const [state, setState] = useState<IllustrationState>("loading");
  const [uri, setUri] = useState<string | null>(null);

  // Subtle "breathe" animation
  const scale = useSharedValue(1.0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  useEffect(() => {
    scale.value = withRepeat(withTiming(1.03, { duration: 4000 }), -1, true);
  }, [scale]);

  useEffect(() => {
    const base = FileSystem.documentDirectory ?? "file:///";
    const path = `${base}lunaby/stories/${storyId}/illustration_01.webp`;

    FileSystem.getInfoAsync(path)
      .then((info) => {
        if (info.exists) {
          setUri(path);
          setState("ready");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  }, [storyId]);

  if (state === "loading") {
    return (
      <View style={[styles.skeleton, style]} testID="illustration-skeleton" />
    );
  }

  if (state === "error" || !uri) {
    return (
      <View
        style={[styles.placeholder, style]}
        testID="illustration-placeholder"
      />
    );
  }

  return (
    <Animated.Image
      testID="illustration-image"
      source={{ uri }}
      style={[styles.image, animatedStyle, style]}
      resizeMode="cover"
    />
  );
}

const styles = StyleSheet.create({
  image: { borderRadius: 20, height: "100%", width: "100%" },
  placeholder: { backgroundColor: "#131726", borderRadius: 20 },
  skeleton: { backgroundColor: "#1E2235", borderRadius: 20 },
});
