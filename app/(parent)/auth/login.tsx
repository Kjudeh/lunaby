import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { supabase } from "@/api/client";
import { getFriendlyAuthError, isDevMode, login } from "@/services/auth/AuthService";
import { useProfileStore } from "@/stores";
import type { LoadingState } from "@/types";

export default function LoginScreen() {
  const router = useRouter();
  const { setParentSession } = useProfileStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<LoadingState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin() {
    if (!email || !password) {
      setErrorMessage("Please enter your email and password.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setErrorMessage("");
    try {
      const session = await login(email.trim(), password);
      setParentSession(session);
      setStatus("success");
      router.replace("/(child)");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  async function handleGoogleLogin() {
    setStatus("loading");
    setErrorMessage("");
    try {
      // TODO Story 2.4: replace with expo-auth-session native OAuth flow for deep-link callback
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
      });
      if (error) throw new Error(getFriendlyAuthError(error.message));
      // OAuth redirects to an external browser; reset to idle so buttons are usable
      // if the user comes back without completing the flow.
      setStatus("idle");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  async function handleAppleLogin() {
    setStatus("loading");
    setErrorMessage("");
    try {
      // TODO Story 2.4: replace with expo-auth-session native OAuth flow for deep-link callback
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "apple",
      });
      if (error) throw new Error(getFriendlyAuthError(error.message));
      // OAuth redirects to an external browser; reset to idle so buttons are usable
      // if the user comes back without completing the flow.
      setStatus("idle");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  const isLoading = status === "loading";

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.subtitle}>Log in to Lunaby</Text>

      {isDevMode() && (
        <View style={styles.devBanner}>
          <Text style={styles.devBannerText}>
            🛠 Dev mode — any email/password works. No backend required.
          </Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#6B7280"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        testID="login-email-input"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#6B7280"
        secureTextEntry
        autoComplete="current-password"
        value={password}
        onChangeText={setPassword}
        testID="login-password-input"
      />

      {status === "error" && (
        <Text style={styles.errorText} testID="login-error-message">
          {errorMessage}
        </Text>
      )}

      <Pressable
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={isLoading}
        testID="login-submit-button"
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Log in</Text>
        )}
      </Pressable>

      <Pressable
        style={[styles.oauthButton, isLoading && styles.buttonDisabled]}
        onPress={handleGoogleLogin}
        disabled={isLoading}
        testID="login-google-button"
      >
        <Text style={styles.oauthButtonText}>Continue with Google</Text>
      </Pressable>

      {Platform.OS === "ios" && (
        <Pressable
          style={[styles.oauthButton, isLoading && styles.buttonDisabled]}
          onPress={handleAppleLogin}
          disabled={isLoading}
          testID="login-apple-button"
        >
          <Text style={styles.oauthButtonText}>Continue with Apple</Text>
        </Pressable>
      )}

      <Link href="/(parent)/auth/register" style={styles.link}>
        Don&apos;t have an account? Sign up
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 8,
    paddingVertical: 14,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  devBanner: {
    backgroundColor: "#1A2D1A",
    borderColor: "#166534",
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  devBannerText: { color: "#86EFAC", fontSize: 13 },
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  errorText: {
    color: "#F87171",
    fontSize: 14,
    marginBottom: 8,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#1E2235",
    borderColor: "#374151",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F9FAFB",
    fontSize: 16,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  link: { color: "#A78BFA", fontSize: 14, marginTop: 24, textAlign: "center" },
  oauthButton: {
    alignItems: "center",
    backgroundColor: "#1E2235",
    borderColor: "#374151",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    paddingVertical: 14,
  },
  oauthButtonText: { color: "#F9FAFB", fontSize: 16, fontWeight: "500" },
  subtitle: { color: "#9CA3AF", fontSize: 16, marginBottom: 32 },
  title: { color: "#F9FAFB", fontSize: 28, fontWeight: "700", marginBottom: 8 },
});
