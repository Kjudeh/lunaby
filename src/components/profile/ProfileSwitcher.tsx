import { useEffect } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { AvatarAnimal, ChildProfile } from "@/types/profile";

// Avatar image map — all pre-bundled PNGs
const AVATAR_IMAGES: Record<AvatarAnimal, ReturnType<typeof require>> = {
  fox: require("@/../assets/images/avatars/fox.png"),
  koala: require("@/../assets/images/avatars/koala.png"),
  lion: require("@/../assets/images/avatars/lion.png"),
  bunny: require("@/../assets/images/avatars/bunny.png"),
  owl: require("@/../assets/images/avatars/owl.png"),
  dolphin: require("@/../assets/images/avatars/dolphin.png"),
  bear: require("@/../assets/images/avatars/bear.png"),
  unicorn: require("@/../assets/images/avatars/unicorn.png"),
};

const SCREEN_HEIGHT = 500; // animation start position

interface ProfileSwitcherProps {
  profiles: ChildProfile[];
  activeProfileId: string;
  onSwitch: (id: string) => void;
  onDismiss: () => void;
}

export default function ProfileSwitcher({
  profiles,
  activeProfileId,
  onSwitch,
  onDismiss,
}: ProfileSwitcherProps) {
  const translateY = useSharedValue(SCREEN_HEIGHT);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  useEffect(() => {
    translateY.value = withSpring(0, { damping: 20 });
  }, [translateY]);

  function handleDismiss() {
    translateY.value = withSpring(SCREEN_HEIGHT, { damping: 20 });
    onDismiss();
  }

  function handleCardPress(profileId: string) {
    if (profileId === activeProfileId) {
      handleDismiss();
    } else {
      onSwitch(profileId);
      handleDismiss();
    }
  }

  return (
    <Modal transparent animationType="none" onRequestClose={handleDismiss}>
      <Pressable style={styles.backdrop} onPress={handleDismiss} />
      <Animated.View style={[styles.sheet, animatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>Switch Profile</Text>
          <Pressable
            style={styles.doneButton}
            onPress={handleDismiss}
            testID="profile-switcher-dismiss"
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.profileRow}
        >
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfileId;
            return (
              <Pressable
                key={profile.id}
                testID={`profile-card-${profile.id}`}
                style={[styles.card, isActive && styles.cardActive]}
                onPress={() => handleCardPress(profile.id)}
              >
                <Image
                  source={AVATAR_IMAGES[profile.avatarAnimal]}
                  style={styles.avatar}
                />
                <Text style={styles.name} numberOfLines={1}>
                  {profile.name}
                </Text>
                {isActive && <View style={styles.activeDot} />}
              </Pressable>
            );
          })}

          {profiles.length < 4 ? (
            <Pressable
              testID="profile-card-add"
              style={styles.addCard}
              onPress={() => {
                handleDismiss();
                // Navigation to onboarding is wired in a later story
              }}
            >
              <Text style={styles.addIcon}>+</Text>
              <Text style={styles.addLabel}>Add child</Text>
            </Pressable>
          ) : (
            <View style={styles.maxCard} testID="profile-card-max">
              <Text style={styles.maxLabel}>Max. 4 profiles</Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  activeDot: {
    backgroundColor: "#A78BFA",
    borderRadius: 4,
    height: 8,
    marginTop: 4,
    width: 8,
  },
  addCard: {
    alignItems: "center",
    backgroundColor: "#1E2235",
    borderColor: "#374151",
    borderRadius: 16,
    borderStyle: "dashed",
    borderWidth: 1,
    justifyContent: "center",
    marginHorizontal: 8,
    padding: 12,
    width: 80,
  },
  addIcon: { color: "#A78BFA", fontSize: 28 },
  addLabel: { color: "#9CA3AF", fontSize: 11, marginTop: 4 },
  avatar: { borderRadius: 28, height: 56, width: 56 },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.5)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  card: {
    alignItems: "center",
    backgroundColor: "#1E2235",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    marginHorizontal: 8,
    padding: 12,
    width: 80,
  },
  cardActive: { borderColor: "#A78BFA" },
  doneButton: { padding: 4 },
  doneText: { color: "#A78BFA", fontSize: 16, fontWeight: "600" },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  maxCard: {
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 8,
    padding: 12,
    width: 80,
  },
  maxLabel: { color: "#6B7280", fontSize: 11, textAlign: "center" },
  name: { color: "#F9FAFB", fontSize: 12, marginTop: 6 },
  profileRow: { paddingHorizontal: 8, paddingVertical: 8 },
  sheet: {
    backgroundColor: "#131726",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    bottom: 0,
    left: 0,
    paddingBottom: 32,
    position: "absolute",
    right: 0,
  },
  title: { color: "#F9FAFB", fontSize: 16, fontWeight: "700" },
});
