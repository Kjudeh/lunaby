import { Slot } from "expo-router";

import AnimatedThemeWrapper from "@/components/ui/AnimatedThemeWrapper";
import { useUIStore } from "@/stores/uiStore";

// TODO: add bottom navigation bar and Roxy companion overlay here

export default function ChildLayout() {
  const currentTheme = useUIStore((s) => s.state.currentTheme);

  return (
    <AnimatedThemeWrapper theme={currentTheme}>
      <Slot />
    </AnimatedThemeWrapper>
  );
}
