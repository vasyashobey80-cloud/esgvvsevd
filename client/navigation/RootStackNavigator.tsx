import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useLanguage } from "@/contexts/LanguageContext";
import { useProject } from "@/contexts/ProjectContext";
import { t } from "@/lib/i18n";
import ProjectsScreen from "@/screens/ProjectsScreen";
import CreateProjectScreen from "@/screens/CreateProjectScreen";
import SyncTestScreen from "@/screens/SyncTestScreen";
import ProjectTabNavigator from "@/navigation/ProjectTabNavigator";
import { View, ActivityIndicator } from "react-native";
import { Colors } from "@/constants/theme";

export type RootStackParamList = {
  Projects: undefined;
  CreateProject: undefined;
  ProjectTabs: undefined;
  SyncTest: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { language } = useLanguage();
  const { activeProjectId, isLoading } = useProject();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      key={`root-stack-${language}`}
      screenOptions={screenOptions}
      initialRouteName={activeProjectId ? "ProjectTabs" : "Projects"}
    >
      <Stack.Screen
        name="Projects"
        component={ProjectsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CreateProject"
        component={CreateProjectScreen}
        options={{
          headerTitle: t("project.createNew"),
        }}
      />
      <Stack.Screen
        name="SyncTest"
        component={SyncTestScreen}
        options={{
          headerTitle: "Sync Test",
        }}
      />
      <Stack.Screen
        name="ProjectTabs"
        component={ProjectTabNavigator}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
