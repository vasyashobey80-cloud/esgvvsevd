import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PlansScreen from "@/screens/PlansScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";

export type PlansStackParamList = {
  Plans: undefined;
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
    </Stack.Navigator>
  );
}
