import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, Image } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { SectionHeader } from "@/components/SectionHeader";
import { QuickActionButton } from "@/components/QuickActionButton";
import { ProblemCard } from "@/components/ProblemCard";
import { EmptyState } from "@/components/EmptyState";
import { WebWarningBanner } from "@/components/WebWarningBanner";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { dashboardService, type ProblemItem } from "@/lib/db-service";
import type { Problem } from "@/lib/data";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [problems, setProblems] = useState<ProblemItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await dashboardService.getMarkersWithProblems();
      setProblems(data);
    } catch (error) {
      console.error("Failed to load problems:", error);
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

  const handleProblemPress = useCallback(
    (problem: ProblemItem) => {
      navigation.navigate("Main", {
        screen: "PlansTab",
        params: {
          screen: "PlanViewer",
          params: {
            planId: problem.planId,
            highlightMarkerId: problem.markerId,
          },
        },
      } as any);
    },
    [navigation]
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <WebWarningBanner />
      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <SectionHeader title={t("dashboard.quickActions")} />
        <View style={styles.quickActionsGrid}>
          <QuickActionButton
            icon="plus-circle"
            label={t("action.addMarker")}
            color={Colors.light.accent}
          />
          <QuickActionButton
            icon="alert-triangle"
            label={t("action.addIssue")}
            color={Colors.light.error}
          />
          <QuickActionButton
            icon="search"
            label={t("action.search")}
            color={Colors.light.link}
          />
          <QuickActionButton
            icon="file-text"
            label={t("action.lastPlan")}
            color="#2E86DE"
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <SectionHeader
          title={t("dashboard.problems")}
          count={problems.length}
        />
        {problems.length > 0 ? (
          problems.map((problem, index) => (
            <ProblemCard
              key={`${problem.markerId}-${problem.reason}-${index}`}
              problem={problem}
              onPress={() => handleProblemPress(problem)}
            />
          ))
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.backgroundDefault },
            ]}
          >
            <EmptyState
              image={require("../../assets/images/empty-problems.png")}
              title={t("dashboard.noProblems")}
              description={t("dashboard.allGood")}
            />
          </View>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <SectionHeader title={t("dashboard.today")} />
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <EmptyState
            image={require("../../assets/images/empty-today.png")}
            title={t("dashboard.noTasks")}
          />
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  emptyCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
});
