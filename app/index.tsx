import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { restoreSession } from "@/services/auth/AuthService";
import { useProfileStore } from "@/stores";

/**
 * Root entry point — checks for a stored Supabase session.
 * Authenticated  → child home
 * Unauthenticated → parent login
 */
export default function Index() {
  const { setParentSession } = useProfileStore();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    restoreSession()
      .then((session) => {
        if (session) {
          setParentSession(session);
          setAuthenticated(true);
        }
      })
      .catch(() => {
        // No valid session — show login
      })
      .finally(() => setChecking(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B0E1A",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color="#A78BFA" size="large" />
      </View>
    );
  }

  return <Redirect href={authenticated ? "/(child)" : "/(parent)/auth/login"} />;
}
