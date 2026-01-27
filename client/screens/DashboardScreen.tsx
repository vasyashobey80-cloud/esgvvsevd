import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, Image, Alert } from "react-native";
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
import { dashboardService, plansService, type ProblemItem } from "@/lib/db-service";

interface WorkSummary {
  inProgress: number;
  needsTesting: number;
  problems: number;
  completed: number;
}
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
  const [workSummary, setWorkSummary] = useState<WorkSummary>({
    inProgress: 0,
    needsTesting: 0,
    problems: 0,
    completed: 0,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [problemsData, summaryData] = await Promise.all([
        dashboardService.getMarkersWithProblems(),
        dashboardService.getWorkSummary(),
      ]);
      setProblems(problemsData);
      setWorkSummary(summaryData);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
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

  const handleAddMarker = useCallback(() => {
    navigation.navigate("Main", {
      screen: "PlansTab",
      params: {
        screen: "Plans",
      },
    } as any);
  }, [navigation]);

  const handleAddIssue = useCallback(() => {
    navigation.navigate("Main", {
      screen: "PlansTab",
      params: {
        screen: "Plans",
      },
    } as any);
  }, [navigation]);

  const handleSearch = useCallback(() => {
    navigation.navigate("Main", {
      screen: "PlansTab",
      params: {
        screen: "Plans",
      },
    } as any);
  }, [navigation]);

  const handleLastPlan = useCallback(async () => {
    try {
      const plans = await plansService.getAll();
      if (plans.length > 0) {
        const lastPlan = plans.sort((a, b) => 
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )[0];
        navigation.navigate("Main", {
          screen: "PlansTab",
          params: {
            screen: "PlanViewer",
            params: {
              planId: lastPlan.id,
            },
          },
        } as any);
      } else {
        navigation.navigate("Main", {
          screen: "PlansTab",
          params: {
            screen: "Plans",
          },
        } as any);
      }
    } catch (error) {
      console.error("Failed to get last plan:", error);
    }
  }, [navigation]);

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
      <Animated.View entering={FadeInDown.delay(50).duration(400)}>
        <SectionHeader title={t("dashboard.today")} />
        <View style={[styles.todayCard, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.todayRow}>
            <View style={[styles.todayStat, { borderRightWidth: 1, borderRightColor: theme.border }]}>
              <ThemedText style={[styles.todayNumber, { color: Colors.light.accent }]}>
                {workSummary.inProgress}
              </ThemedText>
              <ThemedText style={styles.todayLabel}>{t("dashboard.inProgress")}</ThemedText>
            </View>
            <View style={[styles.todayStat, { borderRightWidth: 1, borderRightColor: theme.border }]}>
              <ThemedText style={[styles.todayNumber, { color: Colors.light.link }]}>
                {workSummary.needsTesting}
              </ThemedText>
              <ThemedText style={styles.todayLabel}>{t("dashboard.needsTesting")}</ThemedText>
            </View>
            <View style={styles.todayStat}>
              <ThemedText style={[styles.todayNumber, { color: workSummary.problems > 0 ? Colors.light.error : Colors.light.success }]}>
                {workSummary.problems}
              </ThemedText>
              <ThemedText style={styles.todayLabel}>{t("dashboard.problemsCount")}</ThemedText>
            </View>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150).duration(400)}>
        <SectionHeader title={t("dashboard.quickActions")} />
        <View style={styles.quickActionsGrid}>
          <QuickActionButton
            icon="plus-circle"
            label={t("action.addMarker")}
            color={Colors.light.accent}
            onPress={handleAddMarker}
          />
          <QuickActionButton
            icon="alert-triangle"
            label={t("action.addIssue")}
            color={Colors.light.error}
            onPress={handleAddIssue}
          />
          <QuickActionButton
            icon="search"
            label={t("action.search")}
            color={Colors.light.link}
            onPress={handleSearch}
          />
          <QuickActionButton
            icon="file-text"
            label={t("action.lastPlan")}
            color="#2E86DE"
            onPress={handleLastPlan}
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(250).duration(400)}>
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
  todayCard: {
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  todayRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  todayStat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  todayNumber: {
    fontSize: 28,
    fontWeight: "700",
  },
  todayLabel: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.7,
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
