import React from "react";
import { View, StyleSheet } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { SystemColors, BorderRadius, Spacing } from "@/constants/theme";
import type { SystemCode } from "@/lib/data";
import { t } from "@/lib/i18n";

interface SystemBadgeProps {
  systemCode: SystemCode;
  size?: "small" | "medium";
}

export function SystemBadge({ systemCode, size = "small" }: SystemBadgeProps) {
  const color = SystemColors[systemCode] || SystemColors.GEN;
  const isSmall = size === "small";

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: color + "20",
          paddingHorizontal: isSmall ? Spacing.sm : Spacing.md,
          paddingVertical: isSmall ? 2 : 4,
        },
      ]}
    >
      <ThemedText
        style={[
          styles.text,
          {
            color,
            fontSize: isSmall ? 10 : 12,
          },
        ]}
      >
        {t(`system.${systemCode}`)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: BorderRadius.xs,
    alignSelf: "flex-start",
  },
  text: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
