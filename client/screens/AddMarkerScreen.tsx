import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  TextInput,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SectionHeader } from "@/components/SectionHeader";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { markersService } from "@/lib/db-service";
import { SYSTEMS, getElementTypesBySystem, getElementType } from "@/lib/data";
import type { SystemCode, ElementType } from "@/lib/data";
import type { PlansStackParamList } from "@/navigation/PlansStackNavigator";

const SYSTEM_COLORS: Record<SystemCode, string> = {
  POWER: Colors.light.systemPower,
  LAN: Colors.light.systemLan,
  WIFI: Colors.light.systemWifi,
  CCTV: Colors.light.systemCctv,
  ALARM: Colors.light.systemAlarm,
  IPVD: Colors.light.systemIpvd,
  AV: Colors.light.systemAv,
  GEN: Colors.light.systemGen,
};

export default function AddMarkerScreen() {
  const route = useRoute<RouteProp<PlansStackParamList, "AddMarker">>();
  const navigation = useNavigation<NativeStackNavigationProp<PlansStackParamList>>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { planId, x, y, pageIndex } = route.params;
  const [selectedSystem, setSelectedSystem] = useState<SystemCode | null>(null);
  const [selectedElementType, setSelectedElementType] = useState<ElementType | null>(null);
  const [codeHuman, setCodeHuman] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSystemSelect = useCallback((system: SystemCode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSystem(system);
    setSelectedElementType(null);
    const elements = getElementTypesBySystem(system);
    if (elements.length > 0) {
      setSelectedElementType(elements[0]);
      setCodeHuman(generateCodeHuman(elements[0].code));
    }
  }, []);

  const handleElementTypeSelect = useCallback((elementType: ElementType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedElementType(elementType);
    setCodeHuman(generateCodeHuman(elementType.code));
  }, []);

  const generateCodeHuman = (code: string): string => {
    const timestamp = Date.now().toString(36).slice(-4).toUpperCase();
    return `${code}-${timestamp}`;
  };

  const handleSave = useCallback(async () => {
    if (!selectedElementType || !codeHuman.trim()) return;

    try {
      setSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await markersService.create({
        planSheetId: planId,
        elementTypeCode: selectedElementType.code,
        x,
        y,
        pageIndex,
        statusCode: "planned",
        codeHuman: codeHuman.trim(),
        deviationFlag: false,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to create marker:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  }, [selectedElementType, codeHuman, planId, x, y, navigation]);

  const elementTypes = selectedSystem ? getElementTypesBySystem(selectedSystem) : [];

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
      >
        <SectionHeader title={t("marker.selectSystem")} />
        <View style={styles.systemGrid}>
          {SYSTEMS.map((system) => (
            <Pressable
              key={system.code}
              style={[
                styles.systemButton,
                {
                  backgroundColor:
                    selectedSystem === system.code
                      ? SYSTEM_COLORS[system.code]
                      : theme.backgroundDefault,
                  borderColor:
                    selectedSystem === system.code
                      ? SYSTEM_COLORS[system.code]
                      : theme.border,
                },
              ]}
              onPress={() => handleSystemSelect(system.code)}
            >
              <ThemedText
                style={[
                  styles.systemText,
                  {
                    color:
                      selectedSystem === system.code
                        ? "white"
                        : theme.textPrimary,
                  },
                ]}
              >
                {t(`system.${system.code}`)}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {selectedSystem && elementTypes.length > 0 ? (
          <>
            <SectionHeader title={t("marker.selectElement")} />
            <View style={styles.elementList}>
              {elementTypes.map((elementType) => (
                <Pressable
                  key={elementType.code}
                  style={[
                    styles.elementRow,
                    {
                      backgroundColor:
                        selectedElementType?.code === elementType.code
                          ? Colors.light.accent + "15"
                          : theme.backgroundDefault,
                      borderColor:
                        selectedElementType?.code === elementType.code
                          ? Colors.light.accent
                          : theme.border,
                    },
                  ]}
                  onPress={() => handleElementTypeSelect(elementType)}
                >
                  <View style={styles.elementInfo}>
                    <View
                      style={[
                        styles.elementIcon,
                        { backgroundColor: SYSTEM_COLORS[selectedSystem] + "20" },
                      ]}
                    >
                      <Feather
                        name={elementType.iconName as any}
                        size={18}
                        color={SYSTEM_COLORS[selectedSystem]}
                      />
                    </View>
                    <View>
                      <ThemedText style={styles.elementName}>
                        {t(elementType.nameKey)}
                      </ThemedText>
                      <ThemedText
                        style={[styles.elementCode, { color: theme.textTertiary }]}
                      >
                        {elementType.code}
                      </ThemedText>
                    </View>
                  </View>
                  {selectedElementType?.code === elementType.code ? (
                    <Feather name="check" size={20} color={Colors.light.accent} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {selectedElementType ? (
          <>
            <SectionHeader title={t("marker.code")} />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
              value={codeHuman}
              onChangeText={setCodeHuman}
              placeholder={t("marker.codePlaceholder")}
              placeholderTextColor={theme.textTertiary}
              autoCapitalize="characters"
            />
          </>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.md,
            backgroundColor: theme.backgroundRoot,
            borderTopColor: theme.border,
          },
        ]}
      >
        <Pressable
          style={[
            styles.saveButton,
            {
              backgroundColor:
                selectedElementType && codeHuman.trim()
                  ? Colors.light.accent
                  : theme.textTertiary,
            },
          ]}
          onPress={handleSave}
          disabled={!selectedElementType || !codeHuman.trim() || saving}
        >
          <ThemedText style={styles.saveButtonText}>
            {saving ? t("action.saving") : t("marker.add")}
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  systemGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  systemButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  systemText: {
    fontSize: 14,
    fontWeight: "600",
  },
  elementList: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  elementRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  elementInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  elementIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  elementName: {
    fontSize: 15,
    fontWeight: "600",
  },
  elementCode: {
    fontSize: 12,
    marginTop: 2,
  },
  input: {
    fontSize: 16,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.xl,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
  saveButton: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
