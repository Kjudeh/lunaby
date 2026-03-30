import { Stack } from "expo-router";

export default function LibraryLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="mood/[mood]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
    </Stack>
  );
}
