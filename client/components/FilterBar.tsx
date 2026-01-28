import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { BlurView } from "expo-blur";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, SystemColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import type { SystemCode } from "@/lib/data";

const SYSTEMS: { code: SystemCode; label: string }[] = [
  { code: "POWER", label: "Power" },
  { code: "LAN", label: "LAN" },
  { code: "WIFI", label: "WiFi" },
  { code: "CCTV", label: "CCTV" },
  { code: "ALARM", label: "Alarm" },
  { code: "IPVD", label: "IPVD" },
  { code: "AV", label: "AV" },
  { code: "GEN", label: "General" },
];

const STATUSES = [
  { code: "planned", label: "Planned", color: "#A8A8A8" },
  { code: "in_progress", label: "In Progress", color: "#FFB142" },
  { code: "completed", label: "Completed", color: "#26DE81" },
  { code: "issue", label: "Issue", color: "#EE5A6F" },
];

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeSystems: SystemCode[];
  onSystemToggle: (system: SystemCode) => void;
  activeStatuses: string[];
  onStatusToggle: (status: string) => void;
  showDeviationsOnly: boolean;
  onDeviationToggle: () => void;
  markerCount: number;
  filteredCount: number;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  activeSystems,
  onSystemToggle,
  activeStatuses,
  onStatusToggle,
  showDeviationsOnly,
  onDeviationToggle,
  markerCount,
  filteredCount,
}: FilterBarProps) {
  const { theme, isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const expandHeight = useSharedValue(0);

  const hasActiveFilters =
    activeSystems.length < SYSTEMS.length ||
    activeStatuses.length < STATUSES.length ||
    showDeviationsOnly ||
    searchQuery.length > 0;

  const toggleExpand = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsExpanded(!isExpanded);
    expandHeight.value = withSpring(isExpanded ? 0 : 1);
  };

  const expandedStyle = useAnimatedStyle(() => ({
    height: expandHeight.value * 100,
    opacity: expandHeight.value,
  }));

  return (
    <View style={styles.container}>
      <View style={[styles.mainBar, { backgroundColor: theme.backgroundDefault }]}>
        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name="search" size={16} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={t("common.search")}
            placeholderTextColor={theme.textTertiary}
            value={searchQuery}
            onChangeText={onSearchChange}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => onSearchChange("")}>
              <Feather name="x" size={16} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={[
            styles.filterButton,
            hasActiveFilters && styles.filterButtonActive,
          ]}
          onPress={() => setShowFilterModal(true)}
        >
          <Feather
            name="sliders"
            size={18}
            color={hasActiveFilters ? "#fff" : theme.textSecondary}
          />
          {hasActiveFilters ? (
            <View style={styles.filterBadge}>
              <ThemedText style={styles.filterBadgeText}>
                {filteredCount}/{markerCount}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {SYSTEMS.map((system) => {
          const isActive = activeSystems.includes(system.code);
          return (
            <Pressable
              key={system.code}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSystemToggle(system.code);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive
                    ? SystemColors[system.code]
                    : theme.backgroundSecondary,
                },
              ]}
            >
              <View
                style={[
                  styles.chipDot,
                  { backgroundColor: isActive ? "#fff" : SystemColors[system.code] },
                ]}
              />
              <ThemedText
                style={[
                  styles.chipText,
                  { color: isActive ? "#fff" : theme.text },
                ]}
              >
                {system.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal
        visible={showFilterModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowFilterModal(false)}
        >
          <View
            style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}
          >
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>{t("common.filters")}</ThemedText>
              <Pressable onPress={() => setShowFilterModal(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>

            <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              Status
            </ThemedText>
            <View style={styles.statusGrid}>
              {STATUSES.map((status) => {
                const isActive = activeStatuses.includes(status.code);
                return (
                  <Pressable
                    key={status.code}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onStatusToggle(status.code);
                    }}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: isActive
                          ? status.color
                          : theme.backgroundSecondary,
                      },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.statusChipText,
                        { color: isActive ? "#fff" : theme.text },
                      ]}
                    >
                      {status.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onDeviationToggle();
              }}
              style={[
                styles.deviationToggle,
                {
                  backgroundColor: showDeviationsOnly
                    ? Colors.light.warning
                    : theme.backgroundSecondary,
                },
              ]}
            >
              <Feather
                name="git-pull-request"
                size={18}
                color={showDeviationsOnly ? "#fff" : theme.text}
              />
              <ThemedText
                style={[
                  styles.deviationText,
                  { color: showDeviationsOnly ? "#fff" : theme.text },
                ]}
              >
                Deviations Only
              </ThemedText>
            </Pressable>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.resetButton, { borderColor: theme.border }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  SYSTEMS.forEach((s) => {
                    if (!activeSystems.includes(s.code)) onSystemToggle(s.code);
                  });
                  STATUSES.forEach((s) => {
                    if (!activeStatuses.includes(s.code)) onStatusToggle(s.code);
                  });
                  if (showDeviationsOnly) onDeviationToggle();
                  onSearchChange("");
                }}
              >
                <ThemedText style={styles.resetButtonText}>Reset</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.applyButton, { backgroundColor: Colors.light.accent }]}
                onPress={() => setShowFilterModal(false)}
              >
                <ThemedText style={styles.applyButtonText}>Apply</ThemedText>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 8,
  },
  mainBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  filterButtonActive: {
    backgroundColor: Colors.light.accent,
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#fff",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 8,
  },
  filterBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chipsContent: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "500",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  statusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  statusChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  deviationToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  deviationText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  resetButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  applyButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  applyButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
});
