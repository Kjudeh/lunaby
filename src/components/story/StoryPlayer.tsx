import Slider from "@react-native-community/slider";
import { Pressable, StyleSheet, Text, View } from "react-native";

import SpeedControl from "@/components/story/SpeedControl";
import type { SpeedLevel } from "@/types/audio";

interface StoryPlayerProps {
  storyId: string;
  isPlaying: boolean;
  position: number; // seconds
  duration: number; // seconds
  speed: SpeedLevel;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (positionSeconds: number) => void;
  onSpeedPress: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function StoryPlayer({
  isPlaying,
  position,
  duration,
  speed,
  onPlay,
  onPause,
  onSeek,
  onSpeedPress,
}: StoryPlayerProps) {
  return (
    <View style={styles.container}>
      {/* Seek bar */}
      <Slider
        testID="story-player-seek-bar"
        style={styles.slider}
        minimumValue={0}
        maximumValue={Math.max(duration, 1)}
        value={position}
        minimumTrackTintColor="#A78BFA"
        maximumTrackTintColor="#374151"
        thumbTintColor="#7C3AED"
        onSlidingComplete={onSeek}
      />

      {/* Time labels */}
      <View style={styles.timeRow}>
        <Text testID="story-player-position" style={styles.timeText}>
          {formatTime(position)}
        </Text>
        <Text testID="story-player-duration" style={styles.timeText}>
          {formatTime(duration)}
        </Text>
      </View>

      {/* Controls row: speed + play/pause */}
      <View style={styles.controlsRow}>
        <SpeedControl speed={speed} onPress={onSpeedPress} />

        <Pressable
          testID="story-player-play-pause"
          style={styles.playButton}
          onPress={isPlaying ? onPause : onPlay}
          accessibilityLabel={isPlaying ? "Pause" : "Play"}
        >
          <Text style={styles.playIcon}>{isPlaying ? "⏸" : "▶"}</Text>
        </Pressable>

        {/* Spacer to balance the layout */}
        <View style={styles.spacer} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  playButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 40,
    height: 80,
    justifyContent: "center",
    marginTop: 16,
    width: 80,
  },
  playIcon: { color: "#fff", fontSize: 28 },
  controlsRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    width: "100%",
  },
  slider: { height: 40, width: "100%" },
  spacer: { width: 60 },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    width: "100%",
  },
  timeText: { color: "#9CA3AF", fontSize: 13 },
});
