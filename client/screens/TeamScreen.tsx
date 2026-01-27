import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, FlatList, RefreshControl } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";

import { TeamMemberCard } from "@/components/TeamMemberCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTeamMembers, saveTeamMembers } from "@/lib/storage";
import type { TeamMember } from "@/lib/data";

const DEMO_MEMBERS: TeamMember[] = [
  {
    id: "1",
    name: "Jan Novák",
    email: "jan.novak@example.com",
    role: "OWNER_ADMIN",
  },
  {
    id: "2",
    name: "Petr Svoboda",
    email: "petr.svoboda@example.com",
    role: "FOREMAN",
  },
  {
    id: "3",
    name: "Martin Dvořák",
    email: "martin.dvorak@example.com",
    role: "WORKER",
  },
  {
    id: "4",
    name: "Олександр Коваленко",
    email: "oleksandr.k@example.com",
    role: "WORKER",
  },
];

export default function TeamScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { language } = useLanguage();

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      let data = await getTeamMembers();
      if (data.length === 0) {
        data = DEMO_MEMBERS;
        await saveTeamMembers(data);
      }
      setMembers(data);
    } catch {
      setMembers(DEMO_MEMBERS);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const renderItem = useCallback(
    ({ item, index }: { item: TeamMember; index: number }) => (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
        <TeamMemberCard member={item} />
      </Animated.View>
    ),
    [],
  );

  const renderEmpty = useCallback(
    () => (
      <View
        style={[styles.emptyContainer, { backgroundColor: theme.backgroundDefault }]}
      >
        <EmptyState
          icon="users"
          title={t("team.noMembers")}
          description={t("team.invitePrompt")}
        />
      </View>
    ),
    [theme],
  );

  return (
    <FlatList
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        flexGrow: 1,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={members}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      ListEmptyComponent={renderEmpty}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    borderRadius: 16,
    marginTop: Spacing.xl,
  },
});
