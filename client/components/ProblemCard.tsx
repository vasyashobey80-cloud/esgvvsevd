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
import { SystemBadge } from "@/components/SystemBadge";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, SystemColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import type { Problem, SystemCode } from "@/lib/data";
import { getElementType } from "@/lib/data";
import type { ProblemItem } from "@/lib/db-service";

interface ProblemCardProps {
  problem: Problem | ProblemItem;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const getReasonText = (reason: Problem["reason"]): string => {
  switch (reason) {
    case "missing_photo":
      return t("dashboard.filter.missingPhoto");
    case "missing_test":
      return t("dashboard.filter.missingTest");
    case "deviation":
      return t("dashboard.filter.deviation");
    case "not_completed":
      return t("dashboard.filter.notCompleted");
    case "issue":
      return t("status.issue");
    default:
      return "";
  }
};

const getReasonIcon = (
  reason: Problem["reason"],
): keyof typeof Feather.glyphMap => {
  switch (reason) {
    case "missing_photo":
      return "camera-off";
    case "missing_test":
      return "x-circle";
    case "deviation":
      return "git-pull-request";
    case "not_completed":
      return "clock";
    case "issue":
      return "alert-triangle";
    default:
      return "alert-circle";
  }
};

export function ProblemCard({ problem, onPress }: ProblemCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const elementType = getElementType(problem.elementTypeCode);
  const systemCode = elementType?.system || "GEN";
  const systemColor = SystemColors[systemCode as SystemCode] || SystemColors.GEN;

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
        styles.card,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: systemColor + "20" }]}>
        <Feather
          name={elementType?.iconName as keyof typeof Feather.glyphMap || "circle"}
          size={20}
          color={systemColor}
        />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <ThemedText style={styles.elementName} numberOfLines={1}>
            {t(elementType?.nameKey || "element.GEN_NOTE")}
          </ThemedText>
          <SystemBadge systemCode={systemCode as SystemCode} size="small" />
        </View>
        <View style={styles.footer}>
          <View style={styles.floorBadge}>
            <Feather name="layers" size={12} color={theme.textSecondary} />
            <ThemedText style={[styles.floorText, { color: theme.textSecondary }]}>
              {problem.floorName}
            </ThemedText>
          </View>
          <View style={styles.reasonBadge}>
            <Feather
              name={getReasonIcon(problem.reason)}
              size={12}
              color={Colors.light.error}
            />
            <ThemedText style={[styles.reasonText, { color: Colors.light.error }]}>
              {getReasonText(problem.reason)}
            </ThemedText>
          </View>
        </View>
      </View>
      <Feather name="chevron-right" size={20} color={theme.textTertiary} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: 4,
  },
  elementName: {
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  floorBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  floorText: {
    fontSize: 12,
  },
  reasonBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  reasonText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
