import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardScreen from "@/screens/DashboardScreen";
import DiagnosticScreen from "@/screens/DiagnosticScreen";
import TroubleshootingGuideScreen from "@/screens/TroubleshootingGuideScreen";
import { ProjectHeaderTitle } from "@/components/ProjectHeaderTitle";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";

export type DashboardStackParamList = {
  Dashboard: undefined;
  Diagnostic: undefined;
  TroubleshootingGuide: { guideId: string };
};

const Stack = createNativeStackNavigator<DashboardStackParamList>();

export default function DashboardStackNavigator() {
  const screenOptions = useScreenOptions();
  const { language } = useLanguage();

  return (
    <Stack.Navigator key={`dashboard-stack-${language}`} screenOptions={screenOptions}>
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          headerTitle: () => <ProjectHeaderTitle />,
        }}
      />
      <Stack.Screen
        name="Diagnostic"
        component={DiagnosticScreen}
        options={{
          headerTitle: t("diagnostic.title"),
        }}
      />
      <Stack.Screen
        name="TroubleshootingGuide"
        component={TroubleshootingGuideScreen}
        options={{
          headerTitle: t("diagnostic.guides"),
        }}
      />
    </Stack.Navigator>
  );
}
