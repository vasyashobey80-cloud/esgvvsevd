import React, { useState, useCallback } from "react";
import { StyleSheet, View, FlatList, RefreshControl, Pressable, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useProject } from "@/contexts/ProjectContext";
import { teamMembersService, type TeamMember } from "@/lib/db-service";

const ROLE_COLORS: Record<TeamMember["role"], string> = {
  OWNER_ADMIN: Colors.light.error,
  FOREMAN: Colors.light.accent,
  WORKER: Colors.light.success,
  VIEWER: Colors.light.textSecondary,
};

export default function TeamScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { activeProjectId } = useProject();

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeProjectId) return;
    try {
      const data = await teamMembersService.getAll(activeProjectId);
      setMembers(data);
    } catch (error) {
      console.error("Failed to load team members:", error);
    }
  }, [activeProjectId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleAddMember = useCallback(() => {
    navigation.navigate("AddTeamMember" as never);
  }, [navigation]);

  const handleEditMember = useCallback(
    (member: TeamMember) => {
      navigation.navigate("AddTeamMember" as never, {
        memberId: member.id,
        email: member.email,
        name: member.name,
        role: member.role,
      } as never);
    },
    [navigation]
  );

  const handleDeleteMember = useCallback(
    (member: TeamMember) => {
      Alert.alert(
        t("team.deleteConfirmTitle"),
        t("team.deleteConfirmMessage", { name: member.name }),
        [
          { text: t("action.cancel"), style: "cancel" },
          {
            text: t("action.delete"),
            style: "destructive",
            onPress: async () => {
              try {
                await teamMembersService.delete(member.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                loadData();
              } catch (error) {
                console.error("Failed to delete member:", error);
              }
            },
          },
        ]
      );
    },
    [loadData]
  );

  const getInitials = (name: string): string => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const renderItem = useCallback(
    ({ item, index }: { item: TeamMember; index: number }) => (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
        <Pressable
          style={[styles.memberCard, { backgroundColor: theme.backgroundDefault }]}
          onPress={() => handleEditMember(item)}
          onLongPress={() => handleDeleteMember(item)}
        >
          <View style={[styles.avatar, { backgroundColor: ROLE_COLORS[item.role] }]}>
            <ThemedText style={styles.avatarText}>{getInitials(item.name)}</ThemedText>
          </View>
          <View style={styles.memberInfo}>
            <ThemedText style={[styles.memberName, { color: theme.text }]}>
              {item.name}
            </ThemedText>
            <ThemedText style={[styles.memberEmail, { color: theme.textSecondary }]}>
              {item.email}
            </ThemedText>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: ROLE_COLORS[item.role] + "20" }]}>
            <ThemedText style={[styles.roleText, { color: ROLE_COLORS[item.role] }]}>
              {t(`team.role.${item.role}`)}
            </ThemedText>
          </View>
        </Pressable>
      </Animated.View>
    ),
    [theme, handleEditMember, handleDeleteMember]
  );

  const renderEmpty = useCallback(
    () => (
      <View style={[styles.emptyContainer, { backgroundColor: theme.backgroundDefault }]}>
        <EmptyState
          icon="users"
          title={t("team.noMembers")}
          description={t("team.invitePrompt")}
          actionLabel={t("team.addMember")}
          onAction={handleAddMember}
        />
      </View>
    ),
    [theme, handleAddMember]
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["3xl"] + 80,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      />

      <Pressable
        style={[styles.fab, { bottom: tabBarHeight + Spacing.xl }]}
        onPress={handleAddMember}
      >
        <Feather name="user-plus" size={24} color="#FFFFFF" />
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    ...Typography.headline,
    marginBottom: 2,
  },
  memberEmail: {
    ...Typography.caption,
  },
  roleBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  roleText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: BorderRadius.lg,
    padding: Spacing["2xl"],
  },
  fab: {
    position: "absolute",
    right: Spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.accent,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
