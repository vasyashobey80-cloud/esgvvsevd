import React, { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StatusChip } from "@/components/StatusChip";
import { SectionHeader } from "@/components/SectionHeader";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, SystemColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { markersService, markerPhotosService, problemsService } from "@/lib/db-service";
import type { MarkerPhoto } from "@/lib/db-service";
import { getElementType, getStatusFlow } from "@/lib/data";
import type { Marker, SystemCode } from "@/lib/data";
import type { PlansStackParamList } from "@/navigation/PlansStackNavigator";

const SYSTEM_COLORS: Record<SystemCode, string> = {
  POWER: SystemColors.POWER,
  LAN: SystemColors.LAN,
  WIFI: SystemColors.WIFI,
  CCTV: SystemColors.CCTV,
  ALARM: SystemColors.ALARM,
  IPVD: SystemColors.IPVD,
  AV: SystemColors.AV,
  GEN: SystemColors.GEN,
};

export default function MarkerDetailsScreen() {
  const route = useRoute<RouteProp<PlansStackParamList, "MarkerDetails">>();
  const navigation = useNavigation<NativeStackNavigationProp<PlansStackParamList>>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { markerId, planId } = route.params;
  const [marker, setMarker] = useState<Marker | null>(null);
  const [photos, setPhotos] = useState<MarkerPhoto[]>([]);
  const [notes, setNotes] = useState("");
  const [deviationNote, setDeviationNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [markerId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [markerData, photosData] = await Promise.all([
        markersService.getById(markerId),
        markerPhotosService.getByMarkerId(markerId),
      ]);
      if (markerData) {
        setMarker(markerData);
        setNotes(markerData.notes || "");
        setDeviationNote(markerData.deviationNote || "");
      }
      setPhotos(photosData);
    } catch (error) {
      console.error("Failed to load marker data:", error);
    } finally {
      setLoading(false);
    }
  };

  const elementType = marker ? getElementType(marker.elementTypeCode) : null;
  const statusFlow = elementType ? getStatusFlow(elementType.statusFlow) : null;
  const systemColor = elementType ? SYSTEM_COLORS[elementType.system] : theme.textSecondary;

  const handleStatusChange = useCallback(
    async (newStatus: string) => {
      if (!marker) return;
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await markersService.update(markerId, { statusCode: newStatus });
        setMarker((prev) => (prev ? { ...prev, statusCode: newStatus } : null));

        if (newStatus === "issue" && marker.statusCode !== "issue") {
          await problemsService.create({
            markerId,
            elementTypeCode: marker.elementTypeCode,
            floorName: "Floor",
            reason: "issue",
          });
        }

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error("Failed to update status:", error);
      }
    },
    [marker, markerId]
  );

  const handleToggleDeviation = useCallback(async () => {
    if (!marker) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const newFlag = !marker.deviationFlag;
      await markersService.update(markerId, { deviationFlag: newFlag });
      setMarker((prev) => (prev ? { ...prev, deviationFlag: newFlag } : null));

      if (newFlag) {
        await problemsService.create({
          markerId,
          elementTypeCode: marker.elementTypeCode,
          floorName: "Floor",
          reason: "deviation",
        });
      }
    } catch (error) {
      console.error("Failed to toggle deviation:", error);
    }
  }, [marker, markerId]);

  const MIN_DEVIATION_NOTE_LENGTH = 5;

  const handleSaveNotes = useCallback(async () => {
    if (!marker) return;
    
    if (marker.deviationFlag && deviationNote.trim().length < MIN_DEVIATION_NOTE_LENGTH) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        t("marker.deviationRequired"),
        t("marker.deviationMinChars", { count: MIN_DEVIATION_NOTE_LENGTH })
      );
      return;
    }
    
    try {
      setSaving(true);
      await markersService.update(markerId, {
        notes,
        deviationNote: marker.deviationFlag ? deviationNote : undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to save notes:", error);
    } finally {
      setSaving(false);
    }
  }, [marker, markerId, notes, deviationNote]);

  const handleTakePhoto = useCallback(async () => {
    if (!marker) return;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t("permission.camera"), t("permission.cameraRequired"));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const photo = await markerPhotosService.create({
          markerId,
          uri: result.assets[0].uri,
          statusAtCapture: marker.statusCode,
        });
        setPhotos((prev) => [photo, ...prev]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error("Failed to save photo:", error);
      }
    }
  }, [marker, markerId]);

  const handleDeleteMarker = useCallback(() => {
    Alert.alert(
      t("marker.delete"),
      t("marker.deleteConfirm"),
      [
        { text: t("action.cancel"), style: "cancel" },
        {
          text: t("action.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              await markersService.delete(markerId);
              navigation.goBack();
            } catch (error) {
              console.error("Failed to delete marker:", error);
            }
          },
        },
      ]
    );
  }, [markerId, navigation]);

  if (loading || !marker || !elementType) {
    return (
      <ThemedView style={[styles.container, styles.center]}>
        <ThemedText>{t("loading")}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
      >
        <View style={[styles.header, { borderColor: systemColor }]}>
          <View style={styles.headerTop}>
            <View style={[styles.iconContainer, { backgroundColor: systemColor + "20" }]}>
              <Feather name={elementType.iconName as any} size={24} color={systemColor} />
            </View>
            <View style={styles.headerInfo}>
              <ThemedText style={styles.markerCode}>{marker.codeHuman}</ThemedText>
              <ThemedText style={[styles.elementName, { color: theme.textSecondary }]}>
                {t(elementType.nameKey)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.coordinates}>
            <ThemedText style={{ color: theme.textTertiary }}>
              X: {(marker.x * 100).toFixed(1)}% | Y: {(marker.y * 100).toFixed(1)}%
            </ThemedText>
          </View>
        </View>

        <SectionHeader title={t("marker.status")} />
        <View style={styles.statusContainer}>
          {statusFlow?.steps.map((status) => (
            <Pressable
              key={status}
              onPress={() => handleStatusChange(status)}
            >
              <StatusChip
                statusCode={status}
                size={marker.statusCode === status ? "large" : "medium"}
              />
            </Pressable>
          ))}
        </View>

        <SectionHeader title={t("marker.deviation")} />
        <Pressable
          style={[
            styles.deviationToggle,
            {
              backgroundColor: marker.deviationFlag
                ? Colors.light.warning + "20"
                : theme.backgroundDefault,
              borderColor: marker.deviationFlag
                ? Colors.light.warning
                : theme.border,
            },
          ]}
          onPress={handleToggleDeviation}
        >
          <View style={styles.deviationContent}>
            <Feather
              name={marker.deviationFlag ? "alert-triangle" : "check-circle"}
              size={20}
              color={marker.deviationFlag ? Colors.light.warning : theme.textSecondary}
            />
            <ThemedText style={styles.deviationText}>
              {marker.deviationFlag ? t("marker.hasDeviation") : t("marker.noDeviation")}
            </ThemedText>
          </View>
          <Feather
            name={marker.deviationFlag ? "check" : "plus"}
            size={18}
            color={marker.deviationFlag ? Colors.light.warning : theme.textTertiary}
          />
        </Pressable>

        {marker.deviationFlag ? (
          <>
            <View style={styles.quickReasonsRow}>
              {[
                { key: "obstacle", icon: "box" },
                { key: "customerApproved", icon: "check-circle" },
                { key: "routeChange", icon: "git-branch" },
                { key: "projectError", icon: "alert-circle" },
              ].map((reason) => (
                <Pressable
                  key={reason.key}
                  style={[
                    styles.quickReasonButton,
                    {
                      backgroundColor: deviationNote === t(`deviation.${reason.key}`)
                        ? Colors.light.warning + "30"
                        : theme.backgroundDefault,
                      borderColor: deviationNote === t(`deviation.${reason.key}`)
                        ? Colors.light.warning
                        : theme.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setDeviationNote(t(`deviation.${reason.key}`));
                  }}
                >
                  <Feather
                    name={reason.icon as any}
                    size={16}
                    color={deviationNote === t(`deviation.${reason.key}`) ? Colors.light.warning : theme.textSecondary}
                  />
                  <ThemedText
                    style={[
                      styles.quickReasonText,
                      {
                        color: deviationNote === t(`deviation.${reason.key}`) ? Colors.light.warning : theme.text,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {t(`deviation.${reason.key}`)}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              value={deviationNote}
              onChangeText={setDeviationNote}
              placeholder={t("deviation.other")}
              placeholderTextColor={theme.textTertiary}
              multiline
              numberOfLines={3}
            />
          </>
        ) : null}

        <SectionHeader title={t("marker.photos")} />
        <View style={styles.photosRow}>
          <Pressable
            style={[styles.addPhotoButton, { backgroundColor: theme.backgroundDefault }]}
            onPress={handleTakePhoto}
          >
            <Feather name="camera" size={24} color={Colors.light.accent} />
            <ThemedText style={[styles.addPhotoText, { color: Colors.light.accent }]}>
              {t("marker.takePhoto")}
            </ThemedText>
          </Pressable>
          {photos.map((photo) => (
            <View key={photo.id} style={styles.photoThumb}>
              <ThemedText style={{ color: theme.textTertiary }}>
                {photo.statusAtCapture}
              </ThemedText>
            </View>
          ))}
        </View>

        <SectionHeader title={t("marker.notes")} />
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundDefault,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
          value={notes}
          onChangeText={setNotes}
          placeholder={t("marker.notesPlaceholder")}
          placeholderTextColor={theme.textTertiary}
          multiline
          numberOfLines={4}
        />

        <Pressable
          style={[styles.deleteButton, { borderColor: Colors.light.error }]}
          onPress={handleDeleteMarker}
        >
          <Feather name="trash-2" size={18} color={Colors.light.error} />
          <ThemedText style={[styles.deleteText, { color: Colors.light.error }]}>
            {t("marker.delete")}
          </ThemedText>
        </Pressable>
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
          style={[styles.saveButton, { backgroundColor: Colors.light.accent }]}
          onPress={handleSaveNotes}
          disabled={saving}
        >
          <ThemedText style={styles.saveButtonText}>
            {saving ? t("action.saving") : t("action.save")}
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
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    padding: Spacing.lg,
  },
  header: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    marginBottom: Spacing.xl,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    flex: 1,
  },
  markerCode: {
    fontSize: 20,
    fontWeight: "700",
  },
  elementName: {
    fontSize: 14,
    marginTop: 2,
  },
  coordinates: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  statusContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  deviationToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    marginBottom: Spacing.md,
  },
  deviationContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  deviationText: {
    fontSize: 15,
    fontWeight: "500",
  },
  quickReasonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quickReasonButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minWidth: 140,
    flex: 1,
  },
  quickReasonText: {
    fontSize: 12,
    fontWeight: "500",
    flex: 1,
  },
  input: {
    fontSize: 15,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.xl,
    textAlignVertical: "top",
  },
  photosRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  addPhotoButton: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.light.accent,
    borderStyle: "dashed",
  },
  addPhotoText: {
    fontSize: 10,
    marginTop: 4,
    fontWeight: "500",
  },
  photoThumb: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.md,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    marginTop: Spacing.xl,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: "600",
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
