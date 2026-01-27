import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LibraryScreen from "@/screens/LibraryScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";

export type LibraryStackParamList = {
  Library: undefined;
};

const Stack = createNativeStackNavigator<LibraryStackParamList>();

export default function LibraryStackNavigator() {
  const screenOptions = useScreenOptions();
  const { language } = useLanguage();

  return (
    <Stack.Navigator key={`library-stack-${language}`} screenOptions={screenOptions}>
      <Stack.Screen
        name="Library"
        component={LibraryScreen}
        options={{
          headerTitle: t("nav.library"),
        }}
      />
    </Stack.Navigator>
  );
}
