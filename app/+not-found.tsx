import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { showRoxyMessage } from "@/utils/roxyMessage";

export default function NotFound() {
  showRoxyMessage("Oops! We couldn't find that page. Let's go back home.");

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🦊 Uh oh!</Text>
      <Text style={styles.message}>
        This page doesn&apos;t exist. Let&apos;s go somewhere safe!
      </Text>
      <Link href="/(child)" style={styles.link}>
        Go home
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  link: {
    color: "#7C3AED",
    fontSize: 16,
    marginTop: 16,
    textDecorationLine: "underline",
  },
  message: {
    color: "#4B5563",
    fontSize: 16,
    marginTop: 8,
    textAlign: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
  },
});
