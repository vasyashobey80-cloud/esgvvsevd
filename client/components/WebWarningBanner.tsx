import React from "react";
import { StyleSheet, View, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { t } from "@/lib/i18n";

export function WebWarningBanner() {
  const { theme } = useTheme();

  if (Platform.OS !== "web") {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.light.warning }]}>
      <Feather name="alert-triangle" size={18} color="#1a1a1a" />
      <ThemedText style={styles.text}>
        {t("settings.webWarning")}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: "#1a1a1a",
    fontWeight: "500",
  },
});
