import LottieView from "lottie-react-native";
import { useRef } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { AvatarAnimal } from "@/types/profile";

// ── Asset maps ────────────────────────────────────────────────────────────────

const AVATAR_ASSETS: Record<AvatarAnimal, ReturnType<typeof require>> = {
  fox: require("@/../assets/images/avatars/fox.png"),
  koala: require("@/../assets/images/avatars/koala.png"),
  lion: require("@/../assets/images/avatars/lion.png"),
  bunny: require("@/../assets/images/avatars/bunny.png"),
  owl: require("@/../assets/images/avatars/owl.png"),
  dolphin: require("@/../assets/images/avatars/dolphin.png"),
  bear: require("@/../assets/images/avatars/bear.png"),
  unicorn: require("@/../assets/images/avatars/unicorn.png"),
};

const AVATAR_LABELS: Record<AvatarAnimal, string> = {
  fox: "Fox",
  koala: "Koala",
  lion: "Lion",
  bunny: "Bunny",
  owl: "Owl",
  dolphin: "Dolphin",
  bear: "Bear",
  unicorn: "Unicorn",
};

const AVATAR_ORDER: AvatarAnimal[] = [
  "fox",
  "koala",
  "lion",
  "bunny",
  "owl",
  "dolphin",
  "bear",
  "unicorn",
];

const AUTO_ADVANCE_DELAY = 800; // ms — sweet spot per UX-DR5

// ── AvatarCell ────────────────────────────────────────────────────────────────

interface AvatarCellProps {
  animal: AvatarAnimal;
  isSelected: boolean;
  onPress: (animal: AvatarAnimal) => void;
  showConfetti: boolean;
}

function AvatarCell({
  animal,
  isSelected,
  onPress,
  showConfetti,
}: AvatarCellProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePress() {
    scale.value = withSpring(1.2, { damping: 5, stiffness: 200 }, () => {
      scale.value = withSpring(1);
    });
    onPress(animal);
  }

  return (
    <Pressable
      onPress={handlePress}
      testID={`avatar-cell-${animal}`}
      accessibilityLabel={AVATAR_LABELS[animal]}
      accessibilityRole="button"
    >
      <Animated.View
        style={[styles.cell, isSelected && styles.cellSelected, animatedStyle]}
      >
        <Image
          source={AVATAR_ASSETS[animal]}
          style={styles.avatar}
          testID={`avatar-image-${animal}`}
        />
        <Text style={styles.label}>{AVATAR_LABELS[animal]}</Text>

        {showConfetti && (
          <LottieView
            source={require("@/../assets/animations/confetti.json")}
            autoPlay
            loop={false}
            style={StyleSheet.absoluteFillObject}
            testID="avatar-confetti-lottie"
          />
        )}
      </Animated.View>
    </Pressable>
  );
}

// ── AvatarPicker ──────────────────────────────────────────────────────────────

export interface AvatarPickerProps {
  selectedAvatar: AvatarAnimal | null;
  onSelect: (avatar: AvatarAnimal) => void;
}

export default function AvatarPicker({
  selectedAvatar,
  onSelect,
}: AvatarPickerProps) {
  const pendingAnimal = useRef<AvatarAnimal | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleCellPress(animal: AvatarAnimal) {
    pendingAnimal.current = animal;

    // Clear any in-flight timer from a previous tap
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }

    // Auto-advance after animation sweet spot
    timerRef.current = setTimeout(() => {
      onSelect(animal);
    }, AUTO_ADVANCE_DELAY);
  }

  return (
    <View style={styles.grid} testID="avatar-picker">
      {AVATAR_ORDER.map((animal) => (
        <AvatarCell
          key={animal}
          animal={animal}
          isSelected={selectedAvatar === animal}
          onPress={handleCellPress}
          showConfetti={
            pendingAnimal.current === animal && selectedAvatar === animal
          }
        />
      ))}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  avatar: {
    height: 56,
    width: 56,
  },
  cell: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    margin: 6,
    overflow: "hidden",
    padding: 12,
    width: 88,
  },
  cellSelected: {
    borderColor: "#A78BFA", // purple-400 — ring per NativeWind ring-2 ring-purple-400
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  label: {
    color: "#F9FAFB",
    fontSize: 12,
    marginTop: 4,
  },
});
