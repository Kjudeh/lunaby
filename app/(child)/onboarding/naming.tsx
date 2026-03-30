import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import type { AvatarAnimal } from "@/types/profile";

import { useOnboarding } from "./_layout";

/** Default companion name suggestions per avatar animal */
const COMPANION_DEFAULTS: Record<AvatarAnimal, string> = {
  fox: "Finn",
  koala: "Koa",
  lion: "Leo",
  bunny: "Bun",
  owl: "Ollie",
  dolphin: "Delphi",
  bear: "Bruno",
  unicorn: "Luna",
};

const MAX_NAME_LENGTH = 20;

export default function NamingScreen() {
  const router = useRouter();
  const { onboarding, setOnboarding } = useOnboarding();

  const [childName, setChildName] = useState(onboarding.childName);
  const [companionName, setCompanionName] = useState(
    onboarding.companionName ||
      (onboarding.avatarAnimal
        ? COMPANION_DEFAULTS[onboarding.avatarAnimal]
        : ""),
  );

  const companionInputRef = useRef<TextInput>(null);

  // If avatarAnimal changes (e.g. user navigated back and re-selected), update default
  useEffect(() => {
    if (!onboarding.companionName && onboarding.avatarAnimal) {
      setCompanionName(COMPANION_DEFAULTS[onboarding.avatarAnimal]);
    }
  }, [onboarding.avatarAnimal, onboarding.companionName]);

  const canAdvance =
    childName.trim().length > 0 && companionName.trim().length > 0;

  function handleNext() {
    if (!canAdvance) return;
    setOnboarding((prev) => ({
      ...prev,
      childName: childName.trim(),
      companionName: companionName.trim(),
    }));
    router.push("/(child)/onboarding/language");
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>What&apos;s their name?</Text>
      <Text style={styles.subtitle}>
        And what should their companion be called?
      </Text>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Child&apos;s name</Text>
        <TextInput
          style={styles.input}
          value={childName}
          onChangeText={setChildName}
          placeholder="e.g. Lily"
          placeholderTextColor="#6B7280"
          maxLength={MAX_NAME_LENGTH}
          autoFocus
          returnKeyType="next"
          onSubmitEditing={() => companionInputRef.current?.focus()}
          testID="naming-child-input"
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Companion&apos;s name</Text>
        <TextInput
          ref={companionInputRef}
          style={styles.input}
          value={companionName}
          onChangeText={setCompanionName}
          placeholder={
            onboarding.avatarAnimal
              ? COMPANION_DEFAULTS[onboarding.avatarAnimal]
              : "Companion name"
          }
          placeholderTextColor="#6B7280"
          maxLength={MAX_NAME_LENGTH}
          returnKeyType="done"
          onSubmitEditing={handleNext}
          testID="naming-companion-input"
        />
      </View>

      <Pressable
        style={[styles.button, !canAdvance && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={!canAdvance}
        testID="naming-next-button"
      >
        <Text style={styles.buttonText}>Next</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 16,
    paddingVertical: 14,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  container: {
    backgroundColor: "#0B0E1A",
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#1E2235",
    borderColor: "#374151",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F9FAFB",
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  label: {
    color: "#9CA3AF",
    fontSize: 14,
    marginBottom: 8,
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 32,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
});
