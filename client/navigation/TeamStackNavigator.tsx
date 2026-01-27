import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import TeamScreen from "@/screens/TeamScreen";
import AddTeamMemberScreen from "@/screens/AddTeamMemberScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TeamMember } from "@/lib/db-service";

export type TeamStackParamList = {
  Team: undefined;
  AddTeamMember: {
    memberId?: string;
    email?: string;
    name?: string;
    role?: TeamMember["role"];
  } | undefined;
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
      <Stack.Screen
        name="AddTeamMember"
        component={AddTeamMemberScreen}
        options={({ route }) => ({
          headerTitle: route.params?.memberId ? t("team.editMember") : t("team.addMember"),
        })}
      />
    </Stack.Navigator>
  );
}
