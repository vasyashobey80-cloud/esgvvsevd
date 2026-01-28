import React, { useCallback, useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ProgressRing } from "@/components/ProgressRing";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { projectsService } from "@/lib/db-service";
import { useProject } from "@/contexts/ProjectContext";
import type { Project } from "@/lib/data";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface ProjectWithStats extends Project {
  totalMarkers: number;
  completedMarkers: number;
  problemsCount: number;
  plansCount: number;
}

export default function ProjectsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { setActiveProject } = useProject();
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      const allProjects = await projectsService.getAll();
      const projectsWithStats = await Promise.all(
        allProjects.map(async (project) => {
          const stats = await projectsService.getProjectStats(project.id);
          return { ...project, ...stats };
        })
      );
      setProjects(projectsWithStats);
    } catch (error) {
      console.error("Failed to load projects:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProjects();
    }, [loadProjects])
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadProjects();
  }, [loadProjects]);

  const handleProjectPress = useCallback(async (project: ProjectWithStats) => {
    await setActiveProject(project.id);
    navigation.reset({
      index: 0,
      routes: [{ name: "ProjectTabs" }],
    });
  }, [setActiveProject, navigation]);

  const handleCreateProject = useCallback(() => {
    navigation.navigate("CreateProject");
  }, [navigation]);

  const getProgress = (completed: number, total: number): number => {
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.center, { paddingTop: insets.top + Spacing["2xl"] }]}>
          <ActivityIndicator size="large" color={Colors.light.accent} />
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + Spacing["2xl"], paddingBottom: insets.bottom + Spacing["4xl"] },
        ]}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <ThemedText style={styles.title}>{t("project.title")}</ThemedText>
          <Pressable
            style={[styles.syncTestButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => navigation.navigate("SyncTest")}
          >
            <Feather name="settings" size={18} color={theme.accent} />
            <ThemedText style={[styles.syncTestText, { color: theme.accent }]}>
              Sync Test
            </ThemedText>
          </Pressable>
        </View>

        {projects.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="folder" size={48} color={theme.textSecondary} />
            </View>
            <ThemedText style={[styles.emptyTitle, { color: theme.text }]}>
              {t("project.noProjects")}
            </ThemedText>
            <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {t("project.startFirst")}
            </ThemedText>
            <Pressable
              style={[styles.createButton, { backgroundColor: Colors.light.accent }]}
              onPress={handleCreateProject}
            >
              <Feather name="plus" size={20} color="#FFFFFF" />
              <ThemedText style={styles.createButtonText}>
                {t("project.createNew")}
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <View style={styles.projectsList}>
            {projects.map((project) => {
              const progress = getProgress(project.completedMarkers, project.totalMarkers);
              
              return (
                <Pressable
                  key={project.id}
                  style={[styles.projectCard, { backgroundColor: theme.backgroundDefault }]}
                  onPress={() => handleProjectPress(project)}
                >
                  <View style={styles.projectHeader}>
                    <ThemedText style={[styles.projectName, { color: theme.text }]} numberOfLines={1}>
                      {project.name}
                    </ThemedText>
                    {project.problemsCount > 0 ? (
                      <View style={[styles.problemsBadge, { backgroundColor: Colors.light.error }]}>
                        <ThemedText style={styles.problemsBadgeText}>
                          {project.problemsCount}
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                  
                  {project.address ? (
                    <View style={styles.addressRow}>
                      <Feather name="map-pin" size={14} color={theme.textSecondary} />
                      <ThemedText style={[styles.addressText, { color: theme.textSecondary }]} numberOfLines={1}>
                        {project.address}
                      </ThemedText>
                    </View>
                  ) : null}

                  <View style={styles.statsRowEnhanced}>
                    <ProgressRing
                      progress={progress}
                      size={52}
                      strokeWidth={5}
                      color={Colors.light.success}
                      backgroundColor={theme.backgroundSecondary}
                    />
                    <View style={styles.statsTextGroup}>
                      <View style={styles.statItem}>
                        <ThemedText style={[styles.statValue, { color: theme.text }]}>
                          {project.plansCount}
                        </ThemedText>
                        <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                          {t("project.plans")}
                        </ThemedText>
                      </View>
                      <View style={styles.statItem}>
                        <ThemedText style={[styles.statValue, { color: theme.text }]}>
                          {project.totalMarkers}
                        </ThemedText>
                        <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                          {t("plan.markers")}
                        </ThemedText>
                      </View>
                      {project.problemsCount > 0 ? (
                        <View style={styles.statItem}>
                          <ThemedText style={[styles.statValue, { color: Colors.light.error }]}>
                            {project.problemsCount}
                          </ThemedText>
                          <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                            {t("project.problems")}
                          </ThemedText>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.cardArrow}>
                    <Feather name="chevron-right" size={20} color={theme.textSecondary} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {projects.length > 0 ? (
        <Pressable
          style={[styles.fab, { bottom: insets.bottom + Spacing["2xl"], backgroundColor: Colors.light.accent }]}
          onPress={handleCreateProject}
        >
          <Feather name="plus" size={24} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: Spacing["2xl"],
  },
  header: {
    marginBottom: Spacing["3xl"],
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    ...Typography.title,
  },
  syncTestButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },
  syncTestText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: Spacing["5xl"],
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.xl,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  emptyTitle: {
    ...Typography.h4,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    ...Typography.body,
    textAlign: "center",
    marginBottom: Spacing["2xl"],
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  createButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  projectsList: {
    gap: 20,
  },
  projectCard: {
    padding: 24,
    borderRadius: 20,
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  projectHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  projectName: {
    ...Typography.h4,
    flex: 1,
  },
  problemsBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.sm,
  },
  problemsBadgeText: {
    ...Typography.caption,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  addressText: {
    ...Typography.body,
    flex: 1,
  },
  statsRow: {
    flexDirection: "row",
    gap: 28,
    marginBottom: 20,
  },
  statsRowEnhanced: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  statsTextGroup: {
    flexDirection: "row",
    flex: 1,
    gap: 24,
  },
  statItem: {
    alignItems: "flex-start",
  },
  statValue: {
    ...Typography.headline,
  },
  statLabel: {
    ...Typography.caption,
  },
  progressContainer: {
    marginBottom: Spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 3,
  },
  cardArrow: {
    position: "absolute",
    right: Spacing.lg,
    top: "50%",
    transform: [{ translateY: -10 }],
  },
  fab: {
    position: "absolute",
    right: Spacing["2xl"],
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
