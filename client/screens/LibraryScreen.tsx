import React, { useMemo } from "react";
import { StyleSheet, View, SectionList } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ElementTypeRow } from "@/components/ElementTypeRow";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, SystemColors, BorderRadius } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { SYSTEMS, ELEMENT_TYPES, getElementTypesBySystem } from "@/lib/data";
import type { SystemCode, ElementType } from "@/lib/data";

interface Section {
  title: string;
  systemCode: SystemCode;
  data: ElementType[];
}

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { language } = useLanguage();

  const sections: Section[] = useMemo(() => {
    return SYSTEMS.map((system) => ({
      title: t(`system.${system.code}`),
      systemCode: system.code,
      data: getElementTypesBySystem(system.code),
    })).filter((section) => section.data.length > 0);
  }, [language]);

  const renderSectionHeader = ({
    section,
  }: {
    section: Section;
  }) => {
    const color = SystemColors[section.systemCode] || SystemColors.GEN;
    const count = section.data.length;

    return (
      <View style={[styles.sectionHeader, { backgroundColor: theme.backgroundRoot }]}>
        <View style={styles.sectionTitleContainer}>
          <View style={[styles.systemDot, { backgroundColor: color }]} />
          <ThemedText style={styles.sectionTitle}>{section.title}</ThemedText>
        </View>
        <View style={[styles.countBadge, { backgroundColor: color + "20" }]}>
          <ThemedText style={[styles.countText, { color }]}>
            {count} {t("library.elements")}
          </ThemedText>
        </View>
      </View>
    );
  };

  const renderItem = ({
    item,
    index,
  }: {
    item: ElementType;
    index: number;
  }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).duration(250)}>
      <ElementTypeRow elementType={item} />
    </Animated.View>
  );

  return (
    <SectionList
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      sections={sections}
      keyExtractor={(item) => item.code}
      renderSectionHeader={renderSectionHeader}
      renderItem={renderItem}
      stickySectionHeadersEnabled={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  systemDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  countBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
  },
  countText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
