import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";

import { PlanCard } from "@/components/PlanCard";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { useProject } from "@/contexts/ProjectContext";
import { plansService, markersService } from "@/lib/db-service";
import type { PlanSheet } from "@/lib/data";
import type { PlansStackParamList } from "@/navigation/PlansStackNavigator";

interface PlanWithCount extends PlanSheet {
  markerCount: number;
}

export default function PlansScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<PlansStackParamList>>();
  const { activeProjectId } = useProject();

  const [plans, setPlans] = useState<PlanWithCount[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeProjectId) {
      setPlans([]);
      setIsLoading(false);
      return;
    }
    
    try {
      const data = await plansService.getAll(activeProjectId);
      const plansWithCounts = await Promise.all(
        data.map(async (plan) => {
          const markers = await markersService.getByPlanId(plan.id);
          return { ...plan, markerCount: markers.length };
        })
      );
      setPlans(plansWithCounts);
    } catch (error) {
      console.error("Failed to load plans:", error);
    } finally {
      setIsLoading(false);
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

  const handleUploadPlan = useCallback(async () => {
    if (!activeProjectId) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/png", "image/jpeg", "image/jpg"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      setIsUploading(true);
      const file = result.assets[0];
      const isImage = file.mimeType?.startsWith("image/") || /\.(png|jpg|jpeg)$/i.test(file.name);
      const extension = file.name.split(".").pop() || (isImage ? "png" : "pdf");
      const fileName = file.name.replace(/\.(pdf|png|jpg|jpeg)$/i, "").replace(/_/g, " ").replace(/-/g, " ");
      
      const plansDir = `${FileSystem.documentDirectory}plans/`;
      const dirInfo = await FileSystem.getInfoAsync(plansDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(plansDir, { intermediates: true });
      }
      
      const permanentUri = `${plansDir}${Date.now()}_${file.name}`;
      await FileSystem.copyAsync({
        from: file.uri,
        to: permanentUri,
      });
      
      await plansService.create({
        projectId: activeProjectId,
        name: fileName,
        floorName: fileName,
        revision: 1,
        pageCount: 1,
        pdfUri: isImage ? undefined : permanentUri,
        imageUri: isImage ? permanentUri : undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch (error) {
      console.error("Failed to upload plan:", error);
      Alert.alert("Upload Failed", "Could not upload the plan. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }, [activeProjectId, loadData]);

  const handleLoadDemo = useCallback(async () => {
    if (!activeProjectId) return;
    
    setIsLoading(true);
    try {
      const plan1 = await plansService.create({
        projectId: activeProjectId,
        name: "Ground Floor - Main Building",
        floorName: "Ground Floor",
        revision: 1,
        pageCount: 1,
      });
      const plan2 = await plansService.create({
        projectId: activeProjectId,
        name: "First Floor - Main Building",
        floorName: "1st Floor",
        revision: 1,
        pageCount: 1,
      });
      const plan3 = await plansService.create({
        projectId: activeProjectId,
        name: "Second Floor - Main Building",
        floorName: "2nd Floor",
        revision: 1,
        pageCount: 1,
      });
      
      const demoMarkers = [
        { planSheetId: plan1.id, elementTypeCode: "outlet_single", x: 0.15, y: 0.25, statusCode: "completed", codeHuman: "P-001", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan1.id, elementTypeCode: "outlet_double", x: 0.35, y: 0.30, statusCode: "installed", codeHuman: "P-002", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan1.id, elementTypeCode: "switch_single", x: 0.55, y: 0.20, statusCode: "mounted", codeHuman: "P-003", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan1.id, elementTypeCode: "data_outlet", x: 0.70, y: 0.40, statusCode: "cable_done", codeHuman: "L-001", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan1.id, elementTypeCode: "camera_dome", x: 0.80, y: 0.15, statusCode: "mounted", codeHuman: "C-001", pageIndex: 0, deviationFlag: true, deviationNote: "Moved 50cm from original position due to beam obstruction" },
        { planSheetId: plan2.id, elementTypeCode: "outlet_single", x: 0.20, y: 0.35, statusCode: "planned", codeHuman: "P-101", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan2.id, elementTypeCode: "wifi_ap", x: 0.50, y: 0.50, statusCode: "installed", codeHuman: "W-001", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan2.id, elementTypeCode: "smoke_detector", x: 0.30, y: 0.60, statusCode: "completed", codeHuman: "A-001", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan3.id, elementTypeCode: "distribution_board", x: 0.10, y: 0.10, statusCode: "completed", codeHuman: "DB-001", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan3.id, elementTypeCode: "outlet_triple", x: 0.45, y: 0.70, statusCode: "installed", codeHuman: "P-201", pageIndex: 0, deviationFlag: false },
        { planSheetId: plan3.id, elementTypeCode: "camera_bullet", x: 0.85, y: 0.25, statusCode: "planned", codeHuman: "C-101", pageIndex: 0, deviationFlag: false },
      ];
      
      for (const marker of demoMarkers) {
        await markersService.create(marker);
      }
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch (error) {
      console.error("Failed to load demo data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [activeProjectId, loadData]);

  const handlePlanPress = useCallback(
    (plan: PlanWithCount) => {
      navigation.navigate("PlanViewer", { planId: plan.id });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item, index }: { item: PlanWithCount; index: number }) => (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
        <PlanCard plan={item} onPress={() => handlePlanPress(item)} />
      </Animated.View>
    ),
    [handlePlanPress]
  );

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <View style={[styles.emptyCard, { backgroundColor: theme.backgroundDefault }]}>
          <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="file-text" size={48} color={theme.textSecondary} />
          </View>
          <ThemedText style={[styles.emptyTitle, { color: theme.text }]}>
            {t("plans.noPlans")}
          </ThemedText>
          <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            {t("plans.uploadPrompt")}
          </ThemedText>
          
          <Pressable
            style={[styles.uploadButton, { backgroundColor: Colors.light.accent }]}
            onPress={handleUploadPlan}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather name="upload" size={20} color="#FFFFFF" />
                <ThemedText style={styles.uploadButtonText}>
                  {t("plans.uploadFirst")}
                </ThemedText>
              </>
            )}
          </Pressable>

          <Pressable
            style={[styles.demoButton, { borderColor: theme.border }]}
            onPress={handleLoadDemo}
          >
            <Feather name="database" size={18} color={theme.textSecondary} />
            <ThemedText style={[styles.demoButtonText, { color: theme.textSecondary }]}>
              {t("plans.loadDemo")}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    ),
    [theme, handleUploadPlan, handleLoadDemo, isUploading]
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        style={styles.list}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing["4xl"],
          paddingHorizontal: Spacing["2xl"],
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        data={plans}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.lg }} />}
      />

      {plans.length > 0 ? (
        <Pressable
          style={[
            styles.fab,
            { bottom: tabBarHeight + Spacing["2xl"], backgroundColor: Colors.light.accent },
          ]}
          onPress={handleUploadPlan}
          disabled={isUploading}
        >
          {isUploading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Feather name="plus" size={24} color="#FFFFFF" />
          )}
        </Pressable>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
  },
  emptyCard: {
    padding: 32,
    borderRadius: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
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
    textAlign: "center",
  },
  emptySubtitle: {
    ...Typography.body,
    textAlign: "center",
    marginBottom: Spacing["2xl"],
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  uploadButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
  demoButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  demoButtonText: {
    ...Typography.body,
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
