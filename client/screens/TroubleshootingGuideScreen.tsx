import React, { useState, useCallback } from "react";
import { StyleSheet, View, ScrollView, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors, BorderRadius, Typography } from "@/constants/theme";
import { t } from "@/lib/i18n";
import {
  TROUBLESHOOTING_GUIDES,
  getSeverityColor,
  getToolName,
  type DiagnosticStep,
} from "@/lib/diagnostics";

type RouteParams = {
  TroubleshootingGuide: {
    guideId: string;
  };
};

export default function TroubleshootingGuideScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, "TroubleshootingGuide">>();

  const guide = TROUBLESHOOTING_GUIDES.find((g) => g.id === route.params.guideId);
  const [currentStepId, setCurrentStepId] = useState<string>(guide?.steps[0]?.id || "");
  const [stepHistory, setStepHistory] = useState<string[]>([]);

  const currentStep = guide?.steps.find((s) => s.id === currentStepId);
  const stepNumber = stepHistory.length + 1;

  const handleAnswer = useCallback(
    (answer: "yes" | "no") => {
      if (!currentStep) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const nextStepId = answer === "yes" ? currentStep.yesNextStep : currentStep.noNextStep;

      if (nextStepId) {
        setStepHistory((prev) => [...prev, currentStepId]);
        setCurrentStepId(nextStepId);
      }
    },
    [currentStep, currentStepId]
  );

  const handleRestart = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStepHistory([]);
    setCurrentStepId(guide?.steps[0]?.id || "");
  }, [guide]);

  const handleBack = useCallback(() => {
    if (stepHistory.length > 0) {
      const previousStepId = stepHistory[stepHistory.length - 1];
      setStepHistory((prev) => prev.slice(0, -1));
      setCurrentStepId(previousStepId);
    }
  }, [stepHistory]);

  if (!guide || !currentStep) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Guide not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: Spacing.xl,
          paddingBottom: insets.bottom + Spacing["3xl"],
          paddingHorizontal: Spacing.xl,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <Animated.View entering={FadeIn.duration(300)}>
          <View style={[styles.headerCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.headerTop}>
              <View
                style={[
                  styles.severityBadge,
                  { backgroundColor: getSeverityColor(guide.severity) },
                ]}
              >
                <ThemedText style={styles.severityText}>
                  {guide.severity === "critical"
                    ? t("diagnostic.severityCritical")
                    : guide.severity === "high"
                    ? t("diagnostic.severityHigh")
                    : guide.severity === "medium"
                    ? t("diagnostic.severityMedium")
                    : t("diagnostic.severityLow")}
                </ThemedText>
              </View>
              <ThemedText style={[styles.timeText, { color: theme.textSecondary }]}>
                ~{guide.estimatedTime} {t("diagnostic.minutes")}
              </ThemedText>
            </View>
            <ThemedText style={[styles.guideTitle, { color: theme.text }]}>
              {t(guide.titleKey)}
            </ThemedText>
            <ThemedText style={[styles.guideDescription, { color: theme.textSecondary }]}>
              {t(guide.descriptionKey)}
            </ThemedText>
          </View>
        </Animated.View>

        {guide.safetyNotes.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100).duration(300)}>
            <View style={[styles.safetyCard, { backgroundColor: Colors.light.warning + "20" }]}>
              <View style={styles.safetyHeader}>
                <Feather name="alert-triangle" size={20} color={Colors.light.warning} />
                <ThemedText style={[styles.safetyTitle, { color: Colors.light.warning }]}>
                  {t("diagnostic.safetyNotes")}
                </ThemedText>
              </View>
              {guide.safetyNotes.map((note, index) => (
                <View key={index} style={styles.safetyItem}>
                  <View style={[styles.safetyBullet, { backgroundColor: Colors.light.warning }]} />
                  <ThemedText style={[styles.safetyText, { color: theme.text }]}>
                    {t(note)}
                  </ThemedText>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(150).duration(300)}>
          <View style={[styles.toolsCard, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={[styles.toolsTitle, { color: theme.text }]}>
              {t("diagnostic.tools")}
            </ThemedText>
            <View style={styles.toolsList}>
              {guide.tools.map((tool, index) => (
                <View key={index} style={[styles.toolChip, { backgroundColor: theme.backgroundSecondary }]}>
                  <Feather name="tool" size={14} color={theme.textSecondary} />
                  <ThemedText style={[styles.toolText, { color: theme.text }]}>
                    {t(getToolName(tool))}
                  </ThemedText>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        <Animated.View key={currentStepId} entering={FadeInDown.duration(300)}>
          <View style={[styles.stepCard, { backgroundColor: theme.backgroundDefault }]}>
            {currentStep.isSolution ? (
              <>
                <View style={styles.solutionHeader}>
                  <View style={[styles.solutionIcon, { backgroundColor: Colors.light.success + "20" }]}>
                    <Feather name="check-circle" size={32} color={Colors.light.success} />
                  </View>
                  <ThemedText style={[styles.solutionTitle, { color: Colors.light.success }]}>
                    {t("diagnostic.solved")}
                  </ThemedText>
                </View>
                <ThemedText style={[styles.solutionText, { color: theme.text }]}>
                  {t(currentStep.instructionKey)}
                </ThemedText>
                {currentStep.solutionKey && (
                  <View style={[styles.solutionBox, { backgroundColor: Colors.light.success + "10" }]}>
                    <ThemedText style={[styles.solutionLabel, { color: Colors.light.success }]}>
                      {t(currentStep.solutionKey)}
                    </ThemedText>
                  </View>
                )}
                <View style={styles.solutionActions}>
                  <Pressable
                    style={[styles.actionButton, { backgroundColor: Colors.light.accent }]}
                    onPress={() => navigation.goBack()}
                  >
                    <ThemedText style={styles.actionButtonText}>{t("diagnostic.close")}</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.actionButtonSecondary, { borderColor: theme.border }]}
                    onPress={handleRestart}
                  >
                    <Feather name="rotate-ccw" size={16} color={theme.text} />
                    <ThemedText style={[styles.actionButtonSecondaryText, { color: theme.text }]}>
                      {t("diagnostic.restart")}
                    </ThemedText>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <View style={styles.stepHeader}>
                  <View style={[styles.stepBadge, { backgroundColor: Colors.light.accent }]}>
                    <ThemedText style={styles.stepBadgeText}>
                      {t("diagnostic.step")} {stepNumber}
                    </ThemedText>
                  </View>
                  {stepHistory.length > 0 && (
                    <Pressable onPress={handleBack} style={styles.backButton}>
                      <Feather name="arrow-left" size={20} color={theme.textSecondary} />
                    </Pressable>
                  )}
                </View>

                <ThemedText style={[styles.stepInstruction, { color: theme.text }]}>
                  {t(currentStep.instructionKey)}
                </ThemedText>

                {currentStep.warningKey && (
                  <View style={[styles.warningBox, { backgroundColor: Colors.light.error + "15" }]}>
                    <Feather name="alert-circle" size={18} color={Colors.light.error} />
                    <ThemedText style={[styles.warningText, { color: Colors.light.error }]}>
                      {t(currentStep.warningKey)}
                    </ThemedText>
                  </View>
                )}

                <View style={[styles.questionBox, { backgroundColor: theme.backgroundSecondary }]}>
                  <ThemedText style={[styles.questionText, { color: theme.text }]}>
                    {t(currentStep.checkKey)}
                  </ThemedText>
                </View>

                <View style={styles.answerButtons}>
                  <Pressable
                    style={[styles.answerButton, { backgroundColor: Colors.light.success }]}
                    onPress={() => handleAnswer("yes")}
                  >
                    <Feather name="check" size={24} color="#FFFFFF" />
                    <ThemedText style={styles.answerButtonText}>{t("diagnostic.yes")}</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.answerButton, { backgroundColor: Colors.light.error }]}
                    onPress={() => handleAnswer("no")}
                  >
                    <Feather name="x" size={24} color="#FFFFFF" />
                    <ThemedText style={styles.answerButtonText}>{t("diagnostic.no")}</ThemedText>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  severityBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  severityText: {
    ...Typography.caption,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  timeText: {
    ...Typography.caption,
  },
  guideTitle: {
    ...Typography.h3,
    marginBottom: Spacing.sm,
  },
  guideDescription: {
    ...Typography.body,
  },
  safetyCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  safetyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  safetyTitle: {
    ...Typography.headline,
  },
  safetyItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  safetyBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  safetyText: {
    ...Typography.body,
    flex: 1,
  },
  toolsCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  toolsTitle: {
    ...Typography.headline,
    marginBottom: Spacing.md,
  },
  toolsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  toolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  toolText: {
    ...Typography.caption,
  },
  stepCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  stepBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  stepBadgeText: {
    ...Typography.caption,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  backButton: {
    padding: Spacing.sm,
  },
  stepInstruction: {
    ...Typography.h4,
    marginBottom: Spacing.lg,
    lineHeight: 28,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  warningText: {
    ...Typography.body,
    flex: 1,
  },
  questionBox: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  questionText: {
    ...Typography.headline,
    textAlign: "center",
  },
  answerButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  answerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  answerButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  solutionHeader: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  solutionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  solutionTitle: {
    ...Typography.h3,
  },
  solutionText: {
    ...Typography.body,
    textAlign: "center",
    marginBottom: Spacing.lg,
    lineHeight: 24,
  },
  solutionBox: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  solutionLabel: {
    ...Typography.headline,
    textAlign: "center",
  },
  solutionActions: {
    gap: Spacing.md,
  },
  actionButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  actionButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  actionButtonSecondary: {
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
});
