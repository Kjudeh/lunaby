import { Stack, usePathname } from "expo-router";
import { createContext, useContext, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { AgeBand, AvatarAnimal } from "@/types/profile";

// ── Onboarding state ──────────────────────────────────────────────────────────

export interface OnboardingState {
  ageBand: AgeBand | null;
  avatarAnimal: AvatarAnimal | null;
  childName: string;
  companionName: string;
  language: string;
  bedtime: string;
}

interface OnboardingContextValue {
  onboarding: OnboardingState;
  setOnboarding: (updater: (prev: OnboardingState) => OnboardingState) => void;
}

const defaultOnboarding: OnboardingState = {
  ageBand: null,
  avatarAnimal: null,
  childName: "",
  companionName: "",
  language: "en",
  bedtime: "20:00",
};

const OnboardingContext = createContext<OnboardingContextValue>({
  onboarding: defaultOnboarding,
  setOnboarding: () => {},
});

export function useOnboarding(): OnboardingContextValue {
  return useContext(OnboardingContext);
}

// ── Progress indicator ────────────────────────────────────────────────────────

// Ordered list of 8 screens — used to compute dot progress
const SCREEN_ORDER = [
  "welcome",
  "profile",
  "avatar",
  "naming",
  "language",
  "bedtime",
  "reveal",
  "first-story",
] as const;

function ProgressDots({ currentStep }: { currentStep: number }) {
  const total = SCREEN_ORDER.length;
  return (
    <View style={styles.dotsRow} testID="onboarding-progress-dots">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, i === currentStep && styles.dotActive]}
          testID={`progress-dot-${i}`}
        />
      ))}
    </View>
  );
}

// ── Layout ────────────────────────────────────────────────────────────────────

export default function OnboardingLayout() {
  const [onboarding, setOnboarding] =
    useState<OnboardingState>(defaultOnboarding);
  const pathname = usePathname();

  // Derive current step index from pathname segment
  const lastSegment = pathname.split("/").pop() ?? "welcome";
  const currentStep = Math.max(
    0,
    SCREEN_ORDER.indexOf(lastSegment as (typeof SCREEN_ORDER)[number]),
  );

  function handleSetOnboarding(
    updater: (prev: OnboardingState) => OnboardingState,
  ) {
    setOnboarding((prev) => updater(prev));
  }

  return (
    <OnboardingContext.Provider
      value={{ onboarding, setOnboarding: handleSetOnboarding }}
    >
      <View style={styles.wrapper}>
        <ProgressDots currentStep={currentStep} />
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </OnboardingContext.Provider>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  dot: {
    backgroundColor: "#374151",
    borderRadius: 4,
    height: 6,
    marginHorizontal: 3,
    width: 6,
  },
  dotActive: {
    backgroundColor: "#A78BFA",
    width: 18,
  },
  dotsRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: 12,
  },
  wrapper: {
    backgroundColor: "#0B0E1A",
    flex: 1,
  },
});
