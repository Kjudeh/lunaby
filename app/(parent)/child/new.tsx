import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { persistActiveChildId } from "@/hooks/useProfileSwitch";
import { createChildProfile } from "@/services/profile/ProfileService";
import { useProfileStore } from "@/stores";
import { AGE_BANDS, type AgeBand, type AvatarAnimal } from "@/types/profile";

// ── Avatar assets ─────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const AVATAR_ASSETS: Record<AvatarAnimal, ReturnType<typeof require>> = {
  fox:     require("@/../assets/images/avatars/fox.png"),
  koala:   require("@/../assets/images/avatars/koala.png"),
  lion:    require("@/../assets/images/avatars/lion.png"),
  bunny:   require("@/../assets/images/avatars/bunny.png"),
  owl:     require("@/../assets/images/avatars/owl.png"),
  dolphin: require("@/../assets/images/avatars/dolphin.png"),
  bear:    require("@/../assets/images/avatars/bear.png"),
  unicorn: require("@/../assets/images/avatars/unicorn.png"),
};

const AVATAR_LABELS: Record<AvatarAnimal, string> = {
  fox:     "🦊 Fox",
  koala:   "🐨 Koala",
  lion:    "🦁 Lion",
  bunny:   "🐰 Bunny",
  owl:     "🦉 Owl",
  dolphin: "🐬 Dolphin",
  bear:    "🐻 Bear",
  unicorn: "🦄 Unicorn",
};

const AVATAR_ORDER: AvatarAnimal[] = [
  "fox", "koala", "lion", "bunny", "owl", "dolphin", "bear", "unicorn",
];

const AGE_BAND_EMOJIS: Record<AgeBand, string> = {
  dreamer:    "🌙",
  explorer:   "🔭",
  adventurer: "⚔️",
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function NewChildScreen() {
  const router = useRouter();
  const { state, addProfile } = useProfileStore();
  const parentId = state.parentSession?.user?.id ?? "";

  const [childName, setChildName]           = useState("");
  const [companionName, setCompanionName]   = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarAnimal | null>(null);
  const [selectedAgeBand, setAgeBand]       = useState<AgeBand | null>(null);
  const [saving, setSaving]                 = useState(false);
  const [error, setError]                   = useState<string | null>(null);

  const canSave = childName.trim().length > 0 && selectedAvatar && selectedAgeBand && !saving;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const profile = await createChildProfile({
        parentId,
        childName:     childName.trim(),
        companionName: companionName.trim() || childName.trim(),
        avatarAnimal:  selectedAvatar!,
        ageBand:       selectedAgeBand!,
        language:      "en",
        bedtime:       "20:00",
      });
      addProfile(profile);
      if (!state.activeChild) {
        // First profile — make it the active child
        useProfileStore.getState().setActiveChild(profile);
        persistActiveChildId(profile.id);
      }
      router.replace("/(parent)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <Text style={styles.title}>Add a child profile</Text>
      <Text style={styles.subtitle}>Personalize Lunaby for your little one</Text>

      {/* Child name */}
      <Text style={styles.label}>Child's name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Emma"
        placeholderTextColor="#6B7280"
        value={childName}
        onChangeText={setChildName}
        autoCapitalize="words"
        returnKeyType="next"
        testID="child-name-input"
      />

      {/* Companion name (optional) */}
      <Text style={styles.label}>
        Companion name{" "}
        <Text style={styles.optional}>(optional)</Text>
      </Text>
      <TextInput
        style={styles.input}
        placeholder={`Defaults to "${childName || "child's name"}"`}
        placeholderTextColor="#6B7280"
        value={companionName}
        onChangeText={setCompanionName}
        autoCapitalize="words"
        returnKeyType="done"
        testID="companion-name-input"
      />

      {/* Age band */}
      <Text style={styles.label}>Age group</Text>
      <View style={styles.ageBandRow}>
        {AGE_BANDS.map((band) => (
          <Pressable
            key={band.id}
            style={[styles.ageBandCard, selectedAgeBand === band.id && styles.ageBandSelected]}
            onPress={() => setAgeBand(band.id)}
            testID={`age-band-${band.id}`}
          >
            <Text style={styles.ageBandEmoji}>{AGE_BAND_EMOJIS[band.id]}</Text>
            <Text style={[styles.ageBandLabel, selectedAgeBand === band.id && styles.ageBandLabelSelected]}>
              {band.label}
            </Text>
            <Text style={styles.ageBandRange}>{band.range} yrs</Text>
            <Text style={styles.ageBandDesc}>{band.description}</Text>
          </Pressable>
        ))}
      </View>

      {/* Avatar picker */}
      <Text style={styles.label}>Choose an avatar</Text>
      <View style={styles.avatarGrid}>
        {AVATAR_ORDER.map((animal) => (
          <Pressable
            key={animal}
            style={[styles.avatarCell, selectedAvatar === animal && styles.avatarSelected]}
            onPress={() => setSelectedAvatar(animal)}
            testID={`avatar-${animal}`}
          >
            <Image source={AVATAR_ASSETS[animal]} style={styles.avatarImage} />
            <Text style={styles.avatarLabel}>{AVATAR_LABELS[animal]}</Text>
          </Pressable>
        ))}
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Save button */}
      <Pressable
        style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
        onPress={() => void handleSave()}
        disabled={!canSave}
        testID="save-child-button"
      >
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Create profile</Text>
        )}
      </Pressable>

      <View style={styles.bottomPad} />
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  ageBandCard: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  ageBandDesc: {
    color: "#6B7280",
    fontSize: 10,
    marginTop: 2,
    textAlign: "center",
  },
  ageBandEmoji: { fontSize: 28, marginBottom: 4 },
  ageBandLabel: { color: "#D1D5DB", fontSize: 13, fontWeight: "600" },
  ageBandLabelSelected: { color: "#A78BFA" },
  ageBandRange: { color: "#9CA3AF", fontSize: 11, marginTop: 2 },
  ageBandRow: { flexDirection: "row", marginBottom: 24 },
  ageBandSelected: { borderColor: "#7C3AED", backgroundColor: "#1E1433" },
  avatarCell: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    margin: 6,
    paddingVertical: 12,
    paddingHorizontal: 8,
    width: "22%",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 24,
  },
  avatarImage: { height: 52, width: 52 },
  avatarLabel: {
    color: "#9CA3AF",
    fontSize: 10,
    marginTop: 4,
    textAlign: "center",
  },
  avatarSelected: { borderColor: "#A78BFA", backgroundColor: "#1E1433" },
  backButton: { marginBottom: 20 },
  backText: { color: "#A78BFA", fontSize: 15 },
  bottomPad: { height: 32 },
  container: {
    padding: 20,
    paddingTop: 56,
  },
  errorBox: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    marginBottom: 16,
    padding: 14,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
  input: {
    backgroundColor: "#111827",
    borderColor: "#374151",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F9FAFB",
    fontSize: 16,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  label: {
    color: "#D1D5DB",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  optional: { color: "#6B7280", fontWeight: "400", textTransform: "none" },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    marginTop: 8,
    paddingVertical: 16,
  },
  saveButtonDisabled: { opacity: 0.4 },
  saveButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  screen: { backgroundColor: "#0B0E1A", flex: 1 },
  subtitle: { color: "#9CA3AF", fontSize: 15, marginBottom: 28 },
  title: {
    color: "#F9FAFB",
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 4,
  },
});
