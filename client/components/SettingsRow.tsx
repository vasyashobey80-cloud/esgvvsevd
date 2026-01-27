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

interface SettingsRowProps {
  icon?: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  showChevron?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SettingsRow({
  icon,
  label,
  value,
  onPress,
  destructive = false,
  showChevron = true,
}: SettingsRowProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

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

  const textColor = destructive ? Colors.light.error : theme.text;
  const iconColor = destructive ? Colors.light.error : Colors.light.accent;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.row,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      {icon ? (
        <View style={[styles.iconContainer, { backgroundColor: iconColor + "15" }]}>
          <Feather name={icon} size={18} color={iconColor} />
        </View>
      ) : null}
      <ThemedText style={[styles.label, { color: textColor }]}>{label}</ThemedText>
      {value ? (
        <ThemedText style={[styles.value, { color: theme.textSecondary }]}>
          {value}
        </ThemedText>
      ) : null}
      {showChevron ? (
        <Feather name="chevron-right" size={18} color={theme.textTertiary} />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  value: {
    fontSize: 14,
    marginRight: Spacing.sm,
  },
});
