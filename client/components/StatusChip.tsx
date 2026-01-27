import React from "react";
import { View, StyleSheet } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { StatusColors, BorderRadius, Spacing } from "@/constants/theme";
import { t } from "@/lib/i18n";

interface StatusChipProps {
  statusCode: string;
  size?: "small" | "medium" | "large";
}

const getStatusColor = (statusCode: string): string => {
  if (statusCode === "completed") return StatusColors.completed;
  if (statusCode === "issue") return StatusColors.issue;
  if (statusCode === "planned") return StatusColors.planned;
  return StatusColors.in_progress;
};

export function StatusChip({ statusCode, size = "medium" }: StatusChipProps) {
  const color = getStatusColor(statusCode);
  const isSmall = size === "small";
  const isLarge = size === "large";

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: color + "20",
          paddingHorizontal: isSmall ? Spacing.sm : isLarge ? Spacing.lg : Spacing.md,
          paddingVertical: isSmall ? 3 : isLarge ? 8 : 5,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText
        style={[
          styles.text,
          {
            color,
            fontSize: isSmall ? 11 : isLarge ? 15 : 13,
          },
        ]}
      >
        {t(`status.${statusCode}`)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.full,
    alignSelf: "flex-start",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    fontWeight: "600",
  },
});
