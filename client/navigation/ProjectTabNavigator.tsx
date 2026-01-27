import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import DashboardStackNavigator from "@/navigation/DashboardStackNavigator";
import PlansStackNavigator from "@/navigation/PlansStackNavigator";
import LibraryStackNavigator from "@/navigation/LibraryStackNavigator";
import TeamStackNavigator from "@/navigation/TeamStackNavigator";
import SettingsStackNavigator from "@/navigation/SettingsStackNavigator";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { useProject } from "@/contexts/ProjectContext";
import { Colors, Spacing, Typography } from "@/constants/theme";
import { ThemedText } from "@/components/ThemedText";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export type ProjectTabParamList = {
  OverviewTab: undefined;
  PlansTab: undefined;
  LibraryTab: undefined;
  TeamTab: undefined;
  SettingsTab: undefined;
};

const Tab = createBottomTabNavigator<ProjectTabParamList>();

function ProjectHeader() {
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
    <Pressable
      style={styles.projectHeader}
      onPress={handleSwitchProject}
    >
      <View style={[styles.projectIcon, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather name="briefcase" size={16} color={Colors.light.accent} />
      </View>
      <ThemedText style={[styles.projectName, { color: theme.text }]} numberOfLines={1}>
        {activeProject?.name || ""}
      </ThemedText>
      <Feather name="chevron-down" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function ProjectTabNavigator() {
  const { theme, isDark } = useTheme();
  const { language } = useLanguage();

  return (
    <Tab.Navigator
      key={`project-tab-navigator-${language}`}
      initialRouteName="OverviewTab"
      screenOptions={{
        tabBarActiveTintColor: Colors.light.accent,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
          }),
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="OverviewTab"
        component={DashboardStackNavigator}
        options={{
          title: t("nav.dashboard"),
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="PlansTab"
        component={PlansStackNavigator}
        options={{
          title: t("nav.plans"),
          tabBarIcon: ({ color, size }) => (
            <Feather name="file-text" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="LibraryTab"
        component={LibraryStackNavigator}
        options={{
          title: t("nav.library"),
          tabBarIcon: ({ color, size }) => (
            <Feather name="grid" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TeamTab"
        component={TeamStackNavigator}
        options={{
          title: t("nav.team"),
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStackNavigator}
        options={{
          title: t("nav.settings"),
          tabBarIcon: ({ color, size }) => (
            <Feather name="settings" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  projectHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  projectIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  projectName: {
    ...Typography.headline,
    maxWidth: 150,
  },
});
