import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import type { TeamMember } from "@/lib/data";

interface TeamMemberCardProps {
  member: TeamMember;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const getRoleColor = (role: TeamMember["role"]): string => {
  switch (role) {
    case "OWNER_ADMIN":
      return Colors.light.accent;
    case "FOREMAN":
      return "#2E86DE";
    case "WORKER":
      return "#26DE81";
    case "VIEWER":
      return "#A8A8A8";
    default:
      return "#A8A8A8";
  }
};

export function TeamMemberCard({ member, onPress }: TeamMemberCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const roleColor = getRoleColor(member.role);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const initials = member.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: roleColor + "20" }]}>
        <ThemedText style={[styles.initials, { color: roleColor }]}>
          {initials}
        </ThemedText>
      </View>
      <View style={styles.content}>
        <ThemedText style={styles.name} numberOfLines={1}>
          {member.name}
        </ThemedText>
        <ThemedText style={[styles.email, { color: theme.textSecondary }]} numberOfLines={1}>
          {member.email}
        </ThemedText>
      </View>
      <View style={[styles.roleBadge, { backgroundColor: roleColor + "20" }]}>
        <ThemedText style={[styles.roleText, { color: roleColor }]}>
          {t(`team.role.${member.role}`)}
        </ThemedText>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  initials: {
    fontSize: 16,
    fontWeight: "700",
  },
  content: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  email: {
    fontSize: 13,
  },
  roleBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  roleText: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
});
