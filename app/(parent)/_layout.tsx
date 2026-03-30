import { Slot, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useParentGate } from "@/hooks/useParentGate";

export default function ParentLayout() {
  const { authenticate } = useParentGate();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setChecking(true);
      authenticate()
        .then((granted) => {
          if (!granted) {
            router.replace("/(child)");
          } else {
            setChecking(false);
          }
        })
        .catch(() => {
          // Biometric hardware failure — send back to child home rather than hanging
          router.replace("/(child)");
        });
    }, [authenticate, router]),
  );

  if (checking) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color="#7C3AED" />
      </View>
    );
  }

  return <Slot />;
}

const styles = StyleSheet.create({
  loader: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
});
