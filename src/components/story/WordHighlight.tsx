import React, { memo } from "react";
import { I18nManager, StyleSheet, Text, View } from "react-native";

import type { SubtitleEntry } from "@/services/subtitleLoader";

// ── Primary-language word highlight (Story 3.2) ───────────────────────────────

interface PrimaryProps {
  words: string[];
  activeIndex: number;
}

const Word = memo(function Word({
  word,
  index,
  isActive,
}: {
  word: string;
  index: number;
  isActive: boolean;
}) {
  return (
    <Text
      testID={isActive ? `word-active-${index}` : `word-normal-${index}`}
      style={[styles.word, isActive && styles.wordActive]}
    >
      {word}{" "}
    </Text>
  );
});

function WordHighlight({ words, activeIndex }: PrimaryProps) {
  return (
    <View style={styles.container} testID="word-highlight-container">
      <Text style={styles.line}>
        {words.map((word, i) => (
          <Word key={i} word={word} index={i} isActive={i === activeIndex} />
        ))}
      </Text>
    </View>
  );
}

export default memo(WordHighlight);

// ── Secondary-language subtitle overlay (Story 9.2) ───────────────────────────

interface SubtitleProps {
  subtitles: SubtitleEntry[];
  activeIndex: number;
  /** BCP-47 language code — used to apply RTL text direction for Arabic */
  language?: string;
}

export const SubtitleOverlay = memo(function SubtitleOverlay({
  subtitles,
  activeIndex,
  language = "en",
}: SubtitleProps) {
  if (!subtitles.length) return null;

  const isRTL = language === "ar" || I18nManager.isRTL;
  const textAlign = isRTL ? ("right" as const) : ("left" as const);

  return (
    <View
      style={styles.subtitleContainer}
      testID="subtitle-overlay-container"
    >
      <Text
        style={[
          styles.subtitleLine,
          { textAlign, writingDirection: isRTL ? "rtl" : "ltr" },
        ]}
      >
        {subtitles.map((entry, i) => (
          <Text
            key={i}
            testID={
              i === activeIndex
                ? `subtitle-active-${i}`
                : `subtitle-normal-${i}`
            }
            style={[
              styles.subtitleWord,
              i === activeIndex && styles.subtitleWordActive,
            ]}
          >
            {entry.word}{" "}
          </Text>
        ))}
      </Text>
    </View>
  );
});

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Primary
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  word: {
    color: "#D1D5DB",
    fontSize: 18,
    lineHeight: 28,
  },
  wordActive: {
    backgroundColor: "rgba(167, 139, 250, 0.2)",
    color: "#A78BFA",
    fontWeight: "700",
  },
  // Subtitle overlay
  subtitleContainer: {
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  subtitleLine: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  subtitleWord: {
    color: "#E5E7EB",
    fontSize: 20, // ≥ 20sp per AC #4
    lineHeight: 30,
  },
  subtitleWordActive: {
    color: "#FCD34D",
    fontWeight: "700",
  },
});
