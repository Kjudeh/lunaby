import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { SafeAreaView, View } from "react-native";

import { restoreSession } from "@/services/auth/AuthService";
import { useProfileStore } from "@/stores";

export default function AuthLayout() {
  const router = useRouter();
  const { setParentSession } = useProfileStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    restoreSession()
      .then((session) => {
        if (session) {
          setParentSession(session);
          router.replace("/(child)");
        }
      })
      .catch(() => {
        // No valid session — stay on auth screens
      })
      .finally(() => setChecking(false));
  }, [router, setParentSession]);

  if (checking) {
    // Blank view while checking stored session — SplashScreen covers this
    return <View style={{ flex: 1, backgroundColor: "#0B0E1A" }} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0E1A" }}>
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaView>
  );
}
