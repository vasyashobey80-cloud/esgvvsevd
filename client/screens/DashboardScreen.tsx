import React, { useState, useCallback } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect, CommonActions } from "@react-navigation/native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ProblemCard } from "@/components/ProblemCard";
import { WebWarningBanner } from "@/components/WebWarningBanner";
import { ProgressRing } from "@/components/ProgressRing";
import { SyncBadge } from "@/components/SyncBadge";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors, BorderRadius, Typography } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useProject } from "@/contexts/ProjectContext";
import { dashboardService, plansService, type ProblemItem } from "@/lib/db-service";

interface WorkSummary {
  inProgress: number;
  needsTesting: number;
  problems: number;
  completed: number;
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { activeProjectId } = useProject();

  const [problems, setProblems] = useState<ProblemItem[]>([]);
  const [workSummary, setWorkSummary] = useState<WorkSummary>({
    inProgress: 0,
    needsTesting: 0,
    problems: 0,
    completed: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeProjectId) return;
    
    try {
      const [problemsData, summaryData] = await Promise.all([
        dashboardService.getMarkersWithProblems(activeProjectId),
        dashboardService.getWorkSummary(activeProjectId),
      ]);
      setProblems(problemsData);
      setWorkSummary(summaryData);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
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

  const handleProblemPress = useCallback(
    (problem: ProblemItem) => {
      navigation.dispatch(
        CommonActions.navigate({
          name: "PlansTab",
          params: {
            screen: "PlanViewer",
            params: { planId: problem.planId, highlightMarkerId: problem.markerId },
          },
        })
      );
    },
    [navigation]
  );

  const navigateToPlans = useCallback(() => {
    navigation.dispatch(
      CommonActions.navigate({
        name: "PlansTab",
        params: { screen: "Plans" },
      })
    );
  }, [navigation]);

  const handleLastPlan = useCallback(async () => {
    if (!activeProjectId) return;
    
    try {
      const plans = await plansService.getAll(activeProjectId);
      if (plans.length > 0) {
        const lastPlan = plans.sort((a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )[0];
        navigation.dispatch(
          CommonActions.navigate({
            name: "PlansTab",
            params: {
              screen: "PlanViewer",
              params: { planId: lastPlan.id },
            },
          })
        );
      } else {
        navigateToPlans();
      }
    } catch (error) {
      console.error("Failed to get last plan:", error);
    }
  }, [activeProjectId, navigation, navigateToPlans]);

  const navigateToDiagnostic = useCallback(() => {
    navigation.dispatch(
      CommonActions.navigate({
        name: "Diagnostic",
      })
    );
  }, [navigation]);

  const totalWork = workSummary.inProgress + workSummary.completed + workSummary.needsTesting;
  const progressPercent = totalWork > 0 ? Math.round((workSummary.completed / totalWork) * 100) : 0;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing["3xl"],
          paddingHorizontal: Spacing["2xl"],
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <WebWarningBanner />

        <Animated.View entering={FadeInDown.duration(300)}>
          <View style={[styles.heroCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.heroHeader}>
              <ThemedText style={[styles.heroTitle, { color: theme.text }]}>
                {t("dashboard.problems")}
              </ThemedText>
              <View style={[
                styles.badge,
                { backgroundColor: workSummary.problems > 0 ? Colors.light.error : Colors.light.success }
              ]}>
                <ThemedText style={styles.badgeText}>
                  {workSummary.problems}
                </ThemedText>
              </View>
            </View>
            
            {problems.length === 0 ? (
              <View style={styles.emptyProblems}>
                <Feather name="check-circle" size={40} color={Colors.light.success} />
                <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {t("dashboard.allGood")}
                </ThemedText>
              </View>
            ) : (
              <View style={styles.problemsList}>
                {problems.slice(0, 5).map((problem) => (
                  <ProblemCard
                    key={`${problem.markerId}-${problem.reason}`}
                    problem={problem}
                    onPress={() => handleProblemPress(problem)}
                  />
                ))}
              </View>
            )}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(300)}>
          <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={[styles.sectionTitle, { color: theme.text }]}>
              {t("dashboard.today")}
            </ThemedText>
            
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <ThemedText style={[styles.statValue, { color: Colors.light.warning }]}>
                  {workSummary.inProgress}
                </ThemedText>
                <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                  {t("dashboard.inProgress")}
                </ThemedText>
              </View>
              
              <View style={styles.statItem}>
                <ThemedText style={[styles.statValue, { color: Colors.light.accent }]}>
                  {workSummary.needsTesting}
                </ThemedText>
                <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                  {t("dashboard.needsTesting")}
                </ThemedText>
              </View>
              
              <View style={styles.statItem}>
                <ThemedText style={[styles.statValue, { color: Colors.light.success }]}>
                  {workSummary.completed}
                </ThemedText>
                <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                  {t("dashboard.completed")}
                </ThemedText>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressRingContainer}>
                <ProgressRing
                  progress={progressPercent}
                  size={100}
                  strokeWidth={10}
                  color={Colors.light.success}
                  backgroundColor={theme.backgroundSecondary}
                />
              </View>
              <View style={styles.progressStats}>
                <View style={styles.progressStatRow}>
                  <View style={[styles.progressDot, { backgroundColor: Colors.light.success }]} />
                  <ThemedText style={[styles.progressStatLabel, { color: theme.textSecondary }]}>
                    {t("dashboard.completed")}
                  </ThemedText>
                  <ThemedText style={[styles.progressStatValue, { color: theme.text }]}>
                    {workSummary.completed}
                  </ThemedText>
                </View>
                <View style={styles.progressStatRow}>
                  <View style={[styles.progressDot, { backgroundColor: Colors.light.warning }]} />
                  <ThemedText style={[styles.progressStatLabel, { color: theme.textSecondary }]}>
                    {t("dashboard.inProgress")}
                  </ThemedText>
                  <ThemedText style={[styles.progressStatValue, { color: theme.text }]}>
                    {workSummary.inProgress}
                  </ThemedText>
                </View>
                <View style={styles.progressStatRow}>
                  <View style={[styles.progressDot, { backgroundColor: Colors.light.error }]} />
                  <ThemedText style={[styles.progressStatLabel, { color: theme.textSecondary }]}>
                    {t("dashboard.problems")}
                  </ThemedText>
                  <ThemedText style={[styles.progressStatValue, { color: theme.text }]}>
                    {workSummary.problems}
                  </ThemedText>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(300)}>
          <View style={styles.quickActions}>
            <Pressable
              style={[styles.actionButton, { backgroundColor: Colors.light.accent }]}
              onPress={handleLastPlan}
            >
              <Feather name="file-text" size={20} color="#FFFFFF" />
              <ThemedText style={styles.actionButtonText}>
                {t("action.lastPlan")}
              </ThemedText>
            </Pressable>
            
            <Pressable
              style={[styles.actionButtonSecondary, { borderColor: theme.border }]}
              onPress={navigateToPlans}
            >
              <Feather name="folder" size={20} color={theme.textSecondary} />
              <ThemedText style={[styles.actionButtonSecondaryText, { color: theme.textSecondary }]}>
                {t("nav.plans")}
              </ThemedText>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(300)}>
          <Pressable
            style={[styles.diagnosticCard, { backgroundColor: Colors.light.warning + "15" }]}
            onPress={navigateToDiagnostic}
          >
            <View style={[styles.diagnosticIcon, { backgroundColor: Colors.light.warning }]}>
              <Feather name="tool" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.diagnosticContent}>
              <ThemedText style={[styles.diagnosticTitle, { color: theme.text }]}>
                {t("diagnostic.title")}
              </ThemedText>
              <ThemedText style={[styles.diagnosticSubtitle, { color: theme.textSecondary }]}>
                {t("diagnostic.selectSymptom")}
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={24} color={Colors.light.warning} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  heroTitle: {
    ...Typography.h4,
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  emptyProblems: {
    alignItems: "center",
    paddingVertical: Spacing["2xl"],
    gap: Spacing.md,
  },
  emptyText: {
    ...Typography.body,
  },
  problemsList: {
    gap: Spacing.sm,
  },
  summaryCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  sectionTitle: {
    ...Typography.h4,
    marginBottom: Spacing.lg,
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    ...Typography.h2,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    ...Typography.caption,
    textAlign: "center",
  },
  progressSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  progressRingContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  progressStats: {
    flex: 1,
    gap: 10,
  },
  progressStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  progressStatLabel: {
    flex: 1,
    fontSize: 13,
  },
  progressStatValue: {
    fontSize: 15,
    fontWeight: "700",
    minWidth: 30,
    textAlign: "right",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    ...Typography.body,
  },
  progressValue: {
    ...Typography.headline,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 4,
  },
  quickActions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  actionButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  actionButtonSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  actionButtonSecondaryText: {
    ...Typography.headline,
  },
  diagnosticCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
    gap: Spacing.md,
  },
  diagnosticIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  diagnosticContent: {
    flex: 1,
  },
  diagnosticTitle: {
    ...Typography.headline,
    marginBottom: Spacing.xs,
  },
  diagnosticSubtitle: {
    ...Typography.caption,
  },
});
