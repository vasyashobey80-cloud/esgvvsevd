import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import TeamScreen from "@/screens/TeamScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";

export type TeamStackParamList = {
  Team: undefined;
};

const Stack = createNativeStackNavigator<TeamStackParamList>();

export default function TeamStackNavigator() {
  const screenOptions = useScreenOptions();
  const { language } = useLanguage();

  return (
    <Stack.Navigator key={`team-stack-${language}`} screenOptions={screenOptions}>
      <Stack.Screen
        name="Team"
        component={TeamScreen}
        options={{
          headerTitle: t("nav.team"),
        }}
      />
    </Stack.Navigator>
  );
}
