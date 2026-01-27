import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, ScrollView, Pressable } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { SettingsRow } from "@/components/SettingsRow";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { getCacheSize, clearAllData } from "@/lib/storage";
import { loadDemoData, clearAllDemoData, getDemoDataStats } from "@/lib/seed-data";

const LANGUAGES = [
  { code: "en" as const, name: "English", flag: "GB" },
  { code: "cs" as const, name: "Čeština", flag: "CZ" },
  { code: "uk" as const, name: "Українська", flag: "UA" },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [cacheSize, setCacheSize] = useState("0 B");
  const [demoStats, setDemoStats] = useState<{ plans: number; markers: number; problems: number }>({ plans: 0, markers: 0, problems: 0 });
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);

  const loadCacheSize = useCallback(async () => {
    const size = await getCacheSize();
    setCacheSize(size);
  }, []);

  const loadStats = useCallback(async () => {
    const stats = await getDemoDataStats();
    setDemoStats(stats);
  }, []);

  useEffect(() => {
    loadCacheSize();
    loadStats();
  }, [loadCacheSize, loadStats]);

  const handleLanguageSelect = async (langCode: "en" | "cs" | "uk") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setLanguage(langCode);
  };

  const handleClearCache = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await clearAllData();
    await loadCacheSize();
  };

  const handleLoadDemo = async () => {
    setIsLoadingDemo(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await loadDemoData();
      await loadStats();
      await loadCacheSize();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to load demo data:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const handleResetData = async () => {
    setIsLoadingDemo(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    try {
      await clearAllDemoData();
      await loadStats();
      await loadCacheSize();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to reset data:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const currentLanguage = LANGUAGES.find((l) => l.code === language);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <ThemedText
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          {t("settings.language")}
        </ThemedText>
        <View style={styles.languageContainer}>
          {LANGUAGES.map((lang) => (
            <LanguageOption
              key={lang.code}
              language={lang}
              isSelected={language === lang.code}
              onSelect={() => handleLanguageSelect(lang.code)}
              theme={theme}
            />
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <ThemedText
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          {t("settings.offlineStorage")}
        </ThemedText>
        <View style={styles.section}>
          <SettingsRow
            icon="hard-drive"
            label={t("settings.cacheSize")}
            value={cacheSize}
            showChevron={false}
          />
          <SettingsRow
            icon="trash-2"
            label={t("settings.clearCache")}
            onPress={handleClearCache}
            destructive
            showChevron={false}
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <ThemedText
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          {t("settings.demoData")}
        </ThemedText>
        <View style={styles.section}>
          <SettingsRow
            icon="database"
            label={t("settings.currentData")}
            value={`${demoStats.plans} ${t("nav.plans")}, ${demoStats.markers} ${t("plan.markers")}`}
            showChevron={false}
          />
          <SettingsRow
            icon="download"
            label={isLoadingDemo ? t("settings.loading") : t("settings.loadDemo")}
            onPress={handleLoadDemo}
            showChevron={false}
          />
          <SettingsRow
            icon="refresh-cw"
            label={t("settings.resetData")}
            onPress={handleResetData}
            destructive
            showChevron={false}
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <ThemedText
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          {t("settings.account")}
        </ThemedText>
        <View style={styles.section}>
          <SettingsRow
            icon="log-out"
            label={t("action.logout")}
            destructive
            showChevron={false}
          />
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(400).duration(400)}
        style={styles.versionContainer}
      >
        <ThemedText style={[styles.versionText, { color: theme.textTertiary }]}>
          {t("settings.version")} 1.0.0
        </ThemedText>
      </Animated.View>
    </ScrollView>
  );
}

interface LanguageOptionProps {
  language: { code: string; name: string; flag: string };
  isSelected: boolean;
  onSelect: () => void;
  theme: any;
}

function LanguageOption({
  language,
  isSelected,
  onSelect,
  theme,
}: LanguageOptionProps) {
  return (
    <Pressable
      onPress={onSelect}
      style={[
        styles.languageOption,
        {
          backgroundColor: isSelected
            ? Colors.light.accent + "15"
            : theme.backgroundDefault,
          borderColor: isSelected ? Colors.light.accent : "transparent",
          borderWidth: 2,
        },
      ]}
      testID={`language-option-${language.code}`}
    >
      <View style={styles.languageContent}>
        <ThemedText
          style={[
            styles.languageName,
            isSelected && { color: Colors.light.accent },
          ]}
        >
          {language.name}
        </ThemedText>
        <ThemedText
          style={[styles.languageFlag, { color: theme.textSecondary }]}
        >
          {language.flag}
        </ThemedText>
      </View>
      <View
        style={[
          styles.radioOuter,
          {
            borderColor: isSelected ? Colors.light.accent : theme.textTertiary,
          },
        ]}
      >
        {isSelected ? (
          <View
            style={[styles.radioInner, { backgroundColor: Colors.light.accent }]}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  section: {
    marginBottom: Spacing.sm,
  },
  languageContainer: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  languageContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  languageName: {
    fontSize: 16,
    fontWeight: "600",
  },
  languageFlag: {
    fontSize: 14,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  versionContainer: {
    alignItems: "center",
    marginTop: Spacing["3xl"],
  },
  versionText: {
    fontSize: 13,
  },
});
