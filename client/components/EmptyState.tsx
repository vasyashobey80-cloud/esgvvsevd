import React from "react";
import { StyleSheet, View, Image, ImageSourcePropType, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, BounceIn } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors } from "@/constants/theme";

type EmptyStateType = 
  | "plans" 
  | "markers" 
  | "problems" 
  | "team" 
  | "photos" 
  | "projects"
  | "search";

interface EmptyStateConfig {
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

const EMPTY_STATE_CONFIG: Record<EmptyStateType, EmptyStateConfig> = {
  plans: { icon: "file-text", color: Colors.light.accent },
  markers: { icon: "map-pin", color: "#2E86DE" },
  problems: { icon: "check-circle", color: Colors.light.success },
  team: { icon: "users", color: "#5F27CD" },
  photos: { icon: "camera", color: "#00D2D3" },
  projects: { icon: "folder", color: Colors.light.warning },
  search: { icon: "search", color: "#A8A8A8" },
};

interface EmptyStateProps {
  type?: EmptyStateType;
  image?: ImageSourcePropType;
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  description?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}

export function EmptyState({ 
  type, 
  image, 
  icon, 
  title, 
  description, 
  action,
  style,
}: EmptyStateProps) {
  const { theme } = useTheme();
  
  const config = type ? EMPTY_STATE_CONFIG[type] : null;
  const displayIcon = icon || config?.icon;
  const displayColor = config?.color || Colors.light.accent;

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={[styles.container, style]}
    >
      {image ? (
        <Image source={image} style={styles.image} resizeMode="contain" />
      ) : displayIcon ? (
        <Animated.View
          entering={BounceIn.delay(100).duration(500)}
          style={[styles.iconOuter, { backgroundColor: displayColor + "12" }]}
        >
          <View style={[styles.iconContainer, { backgroundColor: displayColor + "20" }]}>
            <Feather name={displayIcon} size={40} color={displayColor} />
          </View>
        </Animated.View>
      ) : null}
      
      <ThemedText style={styles.title}>{title}</ThemedText>
      
      {description ? (
        <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
          {description}
        </ThemedText>
      ) : null}

      {action ? <View style={styles.actionContainer}>{action}</View> : null}
    </Animated.View>
  );
}

interface MiniEmptyStateProps {
  icon: keyof typeof Feather.glyphMap;
  message: string;
  color?: string;
}

export function MiniEmptyState({
  icon,
  message,
  color = Colors.light.success,
}: MiniEmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.miniContainer}>
      <View style={[styles.miniIcon, { backgroundColor: color + "15" }]}>
        <Feather name={icon} size={24} color={color} />
      </View>
      <ThemedText style={[styles.miniMessage, { color: theme.textSecondary }]}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["4xl"],
    paddingHorizontal: Spacing.xl,
  },
  image: {
    width: 120,
    height: 120,
    marginBottom: Spacing.xl,
  },
  iconOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },
  actionContainer: {
    marginTop: Spacing.xl,
  },
  miniContainer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  miniIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  miniMessage: {
    fontSize: 14,
    textAlign: "center",
  },
});
