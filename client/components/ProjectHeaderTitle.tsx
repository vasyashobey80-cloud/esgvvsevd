import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useProject } from "@/contexts/ProjectContext";
import { Colors, Spacing, Typography, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export function ProjectHeaderTitle() {
  const { theme } = useTheme();
  const { activeProject, clearActiveProject } = useProject();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleSwitchProject = async () => {
    await clearActiveProject();
    navigation.reset({
      index: 0,
      routes: [{ name: "Projects" }],
    });
  };

  return (
    <Pressable style={styles.container} onPress={handleSwitchProject}>
      <View style={[styles.icon, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather name="briefcase" size={14} color={Colors.light.accent} />
      </View>
      <ThemedText style={[styles.title, { color: theme.text }]} numberOfLines={1}>
        {activeProject?.name || ""}
      </ThemedText>
      <Feather name="chevron-down" size={14} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  icon: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.xs,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    ...Typography.headline,
    maxWidth: 180,
  },
});
