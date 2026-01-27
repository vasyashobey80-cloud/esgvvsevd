import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PlansScreen from "@/screens/PlansScreen";
import PlanViewerScreen from "@/screens/PlanViewerScreen";
import MarkerDetailsScreen from "@/screens/MarkerDetailsScreen";
import AddMarkerScreen from "@/screens/AddMarkerScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";

export type PlansStackParamList = {
  Plans: undefined;
  PlanViewer: { planId: string; highlightMarkerId?: string };
  MarkerDetails: { markerId: string; planId: string };
  AddMarker: { planId: string; x: number; y: number; pageIndex: number };
};

const Stack = createNativeStackNavigator<PlansStackParamList>();

export default function PlansStackNavigator() {
  const screenOptions = useScreenOptions();
  const { language } = useLanguage();

  return (
    <Stack.Navigator key={`plans-stack-${language}`} screenOptions={screenOptions}>
      <Stack.Screen
        name="Plans"
        component={PlansScreen}
        options={{
          headerTitle: t("nav.plans"),
        }}
      />
      <Stack.Screen
        name="PlanViewer"
        component={PlanViewerScreen}
        options={{
          headerTitle: t("plan.viewer"),
        }}
      />
      <Stack.Screen
        name="MarkerDetails"
        component={MarkerDetailsScreen}
        options={{
          headerTitle: t("marker.details"),
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="AddMarker"
        component={AddMarkerScreen}
        options={{
          headerTitle: t("marker.add"),
          presentation: "modal",
        }}
      />
    </Stack.Navigator>
  );
}
