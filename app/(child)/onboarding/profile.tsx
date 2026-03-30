import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { AGE_BANDS } from "@/types/profile";

import { useOnboarding } from "./_layout";

export default function ProfileScreen() {
  const router = useRouter();
  const { onboarding, setOnboarding } = useOnboarding();

  function handleSelectBand(id: (typeof AGE_BANDS)[number]["id"]) {
    setOnboarding((prev) => ({ ...prev, ageBand: id }));
    router.push("/(child)/onboarding/avatar");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>How old is your little one?</Text>
      <Text style={styles.subtitle}>
        We&apos;ll pick the perfect stories for them.
      </Text>

      {AGE_BANDS.map((band) => (
        <Pressable
          key={band.id}
          style={[
            styles.card,
            onboarding.ageBand === band.id && styles.cardSelected,
          ]}
          onPress={() => handleSelectBand(band.id)}
          testID={`age-band-card-${band.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${band.label}, ages ${band.range}`}
        >
          <Text style={styles.cardLabel}>{band.label}</Text>
          <Text style={styles.cardRange}>Ages {band.range}</Text>
          <Text style={styles.cardDescription}>{band.description}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E2235",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    marginBottom: 16,
    padding: 20,
  },
  cardDescription: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 4,
  },
  cardLabel: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "700",
  },
  cardRange: {
    color: "#A78BFA",
    fontSize: 16,
    marginTop: 2,
  },
  cardSelected: {
    borderColor: "#A78BFA",
  },
  container: {
    backgroundColor: "#0B0E1A",
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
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
