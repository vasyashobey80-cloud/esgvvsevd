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
import { Spacing, BorderRadius, SystemColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import type { ElementType, SystemCode } from "@/lib/data";

interface ElementTypeRowProps {
  elementType: ElementType;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ElementTypeRow({ elementType, onPress }: ElementTypeRowProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const systemColor =
    SystemColors[elementType.system as SystemCode] || SystemColors.GEN;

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
      <View
        style={[styles.iconContainer, { backgroundColor: systemColor + "20" }]}
      >
        <Feather
          name={elementType.iconName as keyof typeof Feather.glyphMap}
          size={20}
          color={systemColor}
        />
      </View>
      <View style={styles.content}>
        <ThemedText style={styles.name} numberOfLines={1}>
          {t(elementType.nameKey)}
        </ThemedText>
        <ThemedText style={[styles.code, { color: theme.textSecondary }]}>
          {elementType.code}
        </ThemedText>
      </View>
      <Feather name="chevron-right" size={20} color={theme.textTertiary} />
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
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: "500",
    marginBottom: 2,
  },
  code: {
    fontSize: 12,
  },
});
