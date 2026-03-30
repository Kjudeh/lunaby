import React, { type ReactNode, useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { type AppTheme, THEME_PALETTES } from "@/constants/theme";

interface Props {
  theme: AppTheme;
  children: ReactNode;
}

/**
 * AnimatedThemeWrapper — wraps screen content with a smooth 500ms background
 * colour transition when the story theme changes.
 *
 * Implementation note: uses Reanimated withTiming on opacity for a crossfade
 * rather than animating backgroundColor directly (more performant on native).
 */
export default function AnimatedThemeWrapper({ theme, children }: Props) {
  const opacity = useSharedValue(1);
  const palette = THEME_PALETTES[theme];

  useEffect(() => {
    // Brief fade-out then fade-in on theme change for a crossfade feel
    opacity.value = withTiming(0.85, { duration: 250 }, () => {
      opacity.value = withTiming(1, { duration: 250 });
    });
  }, [theme, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      testID="theme-wrapper"
      style={[
        styles.container,
        { backgroundColor: palette.background },
        animatedStyle,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
