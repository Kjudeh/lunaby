/**
 * LanguagePill — tap to open a language selector.
 * Hidden when the story only has one available language.
 * Shows flag emoji + BCP-47 short code for the active language.
 */
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const LANGUAGE_FLAGS: Record<string, string> = {
  en: "🇬🇧",
  es: "🇪🇸",
  fr: "🇫🇷",
  ar: "🇸🇦",
  de: "🇩🇪",
  pt: "🇧🇷",
  zh: "🇨🇳",
  ja: "🇯🇵",
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  ar: "العربية",
  de: "Deutsch",
  pt: "Português",
  zh: "中文",
  ja: "日本語",
};

function flagFor(lang: string): string {
  return LANGUAGE_FLAGS[lang] ?? "🌐";
}

function nameFor(lang: string): string {
  return LANGUAGE_NAMES[lang] ?? lang.toUpperCase();
}

interface Props {
  /** All BCP-47 short codes available for this story */
  availableLanguages: string[];
  /** Currently active language code */
  activeLanguage: string;
  /** Called with the newly selected language code */
  onSelect: (lang: string) => void;
  /** Shows an inline spinner during the audio switch */
  isSwitching?: boolean;
  testID?: string;
}

export default function LanguagePill({
  availableLanguages,
  activeLanguage,
  onSelect,
  isSwitching = false,
  testID = "language-pill",
}: Props) {
  const [selectorVisible, setSelectorVisible] = useState(false);

  // AC #5: hidden when only one track available
  if (availableLanguages.length <= 1) return null;

  function handleSelect(lang: string) {
    setSelectorVisible(false);
    if (lang !== activeLanguage) {
      onSelect(lang);
    }
  }

  return (
    <>
      <Pressable
        testID={testID}
        style={styles.pill}
        onPress={() => !isSwitching && setSelectorVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`Language: ${nameFor(activeLanguage)}. Tap to change.`}
        accessibilityHint="Opens language selector"
      >
        {isSwitching ? (
          <ActivityIndicator
            testID="language-pill-spinner"
            color="#F9FAFB"
            size="small"
          />
        ) : (
          <Text testID="language-pill-label" style={styles.label}>
            {`${flagFor(activeLanguage)} ${activeLanguage.toUpperCase()}`}
          </Text>
        )}
      </Pressable>

      <Modal
        visible={selectorVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectorVisible(false)}
        testID="language-selector-modal"
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setSelectorVisible(false)}
          testID="language-selector-backdrop"
        />
        <View style={styles.sheet} testID="language-selector-sheet">
          <Text style={styles.sheetTitle}>{"Choose language"}</Text>
          <ScrollView bounces={false}>
            {availableLanguages.map((lang) => (
              <Pressable
                key={lang}
                style={[
                  styles.langRow,
                  lang === activeLanguage && styles.langRowActive,
                ]}
                onPress={() => handleSelect(lang)}
                testID={`language-option-${lang}`}
                accessibilityRole="button"
                accessibilityState={{ selected: lang === activeLanguage }}
              >
                <Text style={styles.langFlag}>{flagFor(lang)}</Text>
                <Text style={styles.langName}>{nameFor(lang)}</Text>
                {lang === activeLanguage && (
                  <Text style={styles.checkmark}>{"✓"}</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  checkmark: { color: "#A78BFA", fontSize: 18, marginLeft: "auto" },
  langFlag: { fontSize: 22, marginRight: 12 },
  langName: { color: "#F9FAFB", flex: 1, fontSize: 16 },
  langRow: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    marginHorizontal: 16,
    marginVertical: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  langRowActive: { backgroundColor: "rgba(167,139,250,0.15)" },
  label: { color: "#F9FAFB", fontSize: 13, fontWeight: "600" },
  pill: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    flexDirection: "row",
    justifyContent: "center",
    minWidth: 56,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sheet: {
    backgroundColor: "#1A1D2E",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    bottom: 0,
    left: 0,
    paddingBottom: 32,
    paddingTop: 16,
    position: "absolute",
    right: 0,
  },
  sheetTitle: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingHorizontal: 32,
    textAlign: "center",
    textTransform: "uppercase",
  },
});
