import { Link } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { supabase } from "@/api/client";
import { getFriendlyAuthError, isDevMode, login, register } from "@/services/auth/AuthService";
import { useProfileStore } from "@/stores";
import type { LoadingState } from "@/types";

type RegistrationStep = "form" | "verify-email";

export default function RegisterScreen() {
  const router = useRouter();
  const { setParentSession } = useProfileStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<LoadingState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [step, setStep] = useState<RegistrationStep>("form");

  async function handleRegister() {
    if (!email || !password || !confirmPassword) {
      setErrorMessage("Please fill in all fields.");
      setStatus("error");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords don't match. Please try again.");
      setStatus("error");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Your password needs to be at least 8 characters long.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setErrorMessage("");
    try {
      await register(email.trim(), password);
      if (isDevMode()) {
        // Dev mode: registration creates a session immediately — skip email verify step
        const session = await login(email.trim(), password);
        setParentSession(session);
        router.replace("/(child)");
      } else {
        setStep("verify-email");
        setStatus("idle");
      }
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  async function handleGoogleRegister() {
    setStatus("loading");
    setErrorMessage("");
    try {
      // TODO Story 2.4: replace with expo-auth-session native OAuth flow for deep-link callback
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
      });
      if (error) throw new Error(getFriendlyAuthError(error.message));
      setStatus("idle");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  async function handleAppleRegister() {
    setStatus("loading");
    setErrorMessage("");
    try {
      // TODO Story 2.4: replace with expo-auth-session native OAuth flow for deep-link callback
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "apple",
      });
      if (error) throw new Error(getFriendlyAuthError(error.message));
      setStatus("idle");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : getFriendlyAuthError(""),
      );
      setStatus("error");
    }
  }

  const isLoading = status === "loading";

  if (step === "verify-email") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Check your inbox</Text>
        <Text style={styles.subtitle}>
          We sent a verification link to{"\n"}
          <Text style={styles.emailHighlight}>{email}</Text>
        </Text>
        <Text style={styles.instructions}>
          Click the link in the email to activate your account, then come back
          to log in.
        </Text>
        <Link
          href="/(parent)/auth/login"
          style={styles.link}
          testID="register-go-to-login"
        >
          Back to log in
        </Link>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.subtitle}>Join Lunaby</Text>

      {isDevMode() && (
        <View style={styles.devBanner}>
          <Text style={styles.devBannerText}>
            🛠 Dev mode — no Supabase needed. Any email/password works.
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
        testID="register-email-input"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#6B7280"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        testID="register-password-input"
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm password"
        placeholderTextColor="#6B7280"
        secureTextEntry
        autoComplete="new-password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        testID="register-confirm-password-input"
      />

      {status === "error" && (
        <Text style={styles.errorText} testID="register-error-message">
          {errorMessage}
        </Text>
      )}

      <Pressable
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleRegister}
        disabled={isLoading}
        testID="register-submit-button"
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Create account</Text>
        )}
      </Pressable>

      <Pressable
        style={[styles.oauthButton, isLoading && styles.buttonDisabled]}
        onPress={handleGoogleRegister}
        disabled={isLoading}
        testID="register-google-button"
      >
        <Text style={styles.oauthButtonText}>Continue with Google</Text>
      </Pressable>

      {Platform.OS === "ios" && (
        <Pressable
          style={[styles.oauthButton, isLoading && styles.buttonDisabled]}
          onPress={handleAppleRegister}
          disabled={isLoading}
          testID="register-apple-button"
        >
          <Text style={styles.oauthButtonText}>Continue with Apple</Text>
        </Pressable>
      )}

      <Link href="/(parent)/auth/login" style={styles.link}>
        Already have an account? Log in
      </Link>
    </ScrollView>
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
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  emailHighlight: { color: "#A78BFA", fontWeight: "600" },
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
  instructions: {
    color: "#9CA3AF",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 32,
    textAlign: "center",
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
