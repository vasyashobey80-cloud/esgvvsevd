import React, { useState, useCallback } from "react";
import { StyleSheet, View, ScrollView, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, CommonActions } from "@react-navigation/native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors, BorderRadius, Typography } from "@/constants/theme";
import { t } from "@/lib/i18n";
import {
  FAULT_CATEGORIES,
  SYMPTOMS,
  TROUBLESHOOTING_GUIDES,
  getSeverityColor,
  type FaultCategory,
  type TroubleshootingGuide,
} from "@/lib/diagnostics";

export default function DiagnosticScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();

  const [selectedCategory, setSelectedCategory] = useState<FaultCategory | null>(null);
  const [selectedSymptom, setSelectedSymptom] = useState<string | null>(null);

  const filteredSymptoms = selectedCategory
    ? SYMPTOMS.filter((s) => s.category === selectedCategory)
    : SYMPTOMS;

  const filteredGuides = selectedCategory
    ? TROUBLESHOOTING_GUIDES.filter((g) => g.category === selectedCategory)
    : TROUBLESHOOTING_GUIDES;

  const handleCategorySelect = useCallback((categoryId: FaultCategory) => {
    setSelectedCategory((prev) => (prev === categoryId ? null : categoryId));
    setSelectedSymptom(null);
  }, []);

  const handleGuidePress = useCallback(
    (guide: TroubleshootingGuide) => {
      navigation.dispatch(
        CommonActions.navigate({
          name: "TroubleshootingGuide",
          params: { guideId: guide.id },
        })
      );
    },
    [navigation]
  );

  const getSeverityLabel = (severity: TroubleshootingGuide["severity"]) => {
    switch (severity) {
      case "low":
        return t("diagnostic.severityLow");
      case "medium":
        return t("diagnostic.severityMedium");
      case "high":
        return t("diagnostic.severityHigh");
      case "critical":
        return t("diagnostic.severityCritical");
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing["3xl"],
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <Animated.View entering={FadeInDown.duration(300)}>
          <ThemedText style={[styles.sectionTitle, { color: theme.text }]}>
            {t("diagnostic.selectCategory")}
          </ThemedText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
            contentContainerStyle={styles.categoryContainer}
          >
            {FAULT_CATEGORIES.map((category) => (
              <Pressable
                key={category.id}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor:
                      selectedCategory === category.id
                        ? Colors.light.accent
                        : theme.backgroundDefault,
                    borderColor:
                      selectedCategory === category.id
                        ? Colors.light.accent
                        : theme.border,
                  },
                ]}
                onPress={() => handleCategorySelect(category.id)}
              >
                <Feather
                  name={category.icon as any}
                  size={16}
                  color={
                    selectedCategory === category.id
                      ? "#FFFFFF"
                      : theme.textSecondary
                  }
                />
                <ThemedText
                  style={[
                    styles.categoryText,
                    {
                      color:
                        selectedCategory === category.id
                          ? "#FFFFFF"
                          : theme.text,
                    },
                  ]}
                >
                  {t(category.labelKey)}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(300)}>
          <ThemedText style={[styles.sectionTitle, { color: theme.text }]}>
            {t("diagnostic.selectSymptom")}
          </ThemedText>
          <View style={styles.symptomsContainer}>
            {filteredSymptoms.map((symptom) => {
              const category = FAULT_CATEGORIES.find(
                (c) => c.id === symptom.category
              );
              return (
                <Pressable
                  key={symptom.id}
                  style={[
                    styles.symptomCard,
                    {
                      backgroundColor: theme.backgroundDefault,
                      borderColor:
                        selectedSymptom === symptom.id
                          ? Colors.light.accent
                          : theme.border,
                      borderWidth: selectedSymptom === symptom.id ? 2 : 1,
                    },
                  ]}
                  onPress={() =>
                    setSelectedSymptom((prev) =>
                      prev === symptom.id ? null : symptom.id
                    )
                  }
                >
                  <View style={styles.symptomContent}>
                    <Feather
                      name={category?.icon as any}
                      size={20}
                      color={
                        selectedSymptom === symptom.id
                          ? Colors.light.accent
                          : theme.textSecondary
                      }
                    />
                    <ThemedText
                      style={[styles.symptomText, { color: theme.text }]}
                    >
                      {t(symptom.labelKey)}
                    </ThemedText>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={20}
                    color={theme.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(300)}>
          <ThemedText style={[styles.sectionTitle, { color: theme.text }]}>
            {t("diagnostic.guides")}
          </ThemedText>
          <View style={styles.guidesContainer}>
            {filteredGuides.map((guide) => (
              <Pressable
                key={guide.id}
                style={[
                  styles.guideCard,
                  { backgroundColor: theme.backgroundDefault },
                ]}
                onPress={() => handleGuidePress(guide)}
              >
                <View style={styles.guideHeader}>
                  <View style={styles.guideTitleRow}>
                    <View
                      style={[
                        styles.severityDot,
                        { backgroundColor: getSeverityColor(guide.severity) },
                      ]}
                    />
                    <ThemedText
                      style={[styles.guideTitle, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {t(guide.titleKey)}
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.severityBadge,
                      { backgroundColor: getSeverityColor(guide.severity) + "20" },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.severityText,
                        { color: getSeverityColor(guide.severity) },
                      ]}
                    >
                      {getSeverityLabel(guide.severity)}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText
                  style={[styles.guideDescription, { color: theme.textSecondary }]}
                  numberOfLines={2}
                >
                  {t(guide.descriptionKey)}
                </ThemedText>
                <View style={styles.guideFooter}>
                  <View style={styles.guideMetaItem}>
                    <Feather name="clock" size={14} color={theme.textSecondary} />
                    <ThemedText
                      style={[styles.guideMetaText, { color: theme.textSecondary }]}
                    >
                      {guide.estimatedTime} {t("diagnostic.minutes")}
                    </ThemedText>
                  </View>
                  <View style={styles.guideMetaItem}>
                    <Feather name="tool" size={14} color={theme.textSecondary} />
                    <ThemedText
                      style={[styles.guideMetaText, { color: theme.textSecondary }]}
                    >
                      {guide.tools.length} {t("diagnostic.tools").toLowerCase()}
                    </ThemedText>
                  </View>
                </View>
              </Pressable>
            ))}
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
  sectionTitle: {
    ...Typography.h4,
    marginBottom: Spacing.md,
    marginTop: Spacing.lg,
  },
  categoryScroll: {
    marginHorizontal: -Spacing.lg,
  },
  categoryContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  categoryText: {
    ...Typography.caption,
  },
  symptomsContainer: {
    gap: Spacing.sm,
  },
  symptomCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  symptomContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  symptomText: {
    ...Typography.body,
    flex: 1,
  },
  guidesContainer: {
    gap: Spacing.md,
  },
  guideCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  guideHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  guideTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  guideTitle: {
    ...Typography.headline,
    flex: 1,
  },
  severityBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  severityText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  guideDescription: {
    ...Typography.body,
    marginBottom: Spacing.md,
  },
  guideFooter: {
    flexDirection: "row",
    gap: Spacing.lg,
  },
  guideMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  guideMetaText: {
    ...Typography.caption,
  },
});
