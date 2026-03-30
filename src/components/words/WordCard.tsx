/**
 * WordCard — displays a collected vocabulary word (Story 9.5).
 */
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import type { WordCollectionEntry } from "@/services/WordCollectionService";

interface Props {
  entry: WordCollectionEntry;
  testID?: string;
}

export default function WordCard({ entry, testID = "word-card" }: Props) {
  return (
    <View style={styles.card} testID={testID}>
      <Image
        source={entry.illustrationUrl ? { uri: entry.illustrationUrl } : null}
        style={styles.illustration}
        contentFit="cover"
        testID="word-card-illustration"
      />
      <View style={styles.body}>
        <Text style={styles.word} testID="word-card-word">
          {entry.word}
        </Text>
        <Text style={styles.translation} testID="word-card-translation">
          {entry.translation}
        </Text>
        <Text style={styles.source} testID="word-card-source" numberOfLines={1}>
          {`From story: ${entry.storyId}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingHorizontal: 10, paddingVertical: 8 },
  card: {
    backgroundColor: "#1A1D2E",
    borderRadius: 12,
    flexDirection: "row",
    marginBottom: 10,
    marginHorizontal: 16,
    overflow: "hidden",
  },
  illustration: { height: 80, width: 80 },
  source: { color: "#6B7280", fontSize: 11, marginTop: 4 },
  translation: { color: "#A78BFA", fontSize: 14 },
  word: {
    color: "#F9FAFB",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
  },
});
