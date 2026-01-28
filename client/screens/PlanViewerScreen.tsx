import React, { useState, useCallback, useEffect, useLayoutEffect } from "react";
import {
  StyleSheet,
  View,
  Dimensions,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { MarkerOverlay } from "@/components/MarkerOverlay";
import { RadialMenu } from "@/components/RadialMenu";
import { PdfViewer } from "@/components/PdfViewer";
import { ImagePlanViewer } from "@/components/ImagePlanViewer";
import { OfflineBadge } from "@/components/OfflineBadge";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { markersService, plansService, projectsService } from "@/lib/db-service";
import { syncService } from "@/lib/sync-service";
import type { Marker, PlanSheet, SystemCode, Project } from "@/lib/data";
import { getElementType } from "@/lib/data";
import type { PlansStackParamList } from "@/navigation/PlansStackNavigator";
import { useProject } from "@/contexts/ProjectContext";

const generateCopyCodeHuman = (elementTypeCode: string, existingMarkers: Marker[]): string => {
  const elementType = getElementType(elementTypeCode);
  const systemPrefix = elementType?.system?.charAt(0) || "X";
  
  const existingCodes = existingMarkers
    .filter((m) => m.elementTypeCode === elementTypeCode)
    .map((m) => {
      const match = m.codeHuman.match(/-(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });
  
  const nextNumber = existingCodes.length > 0 ? Math.max(...existingCodes) + 1 : 1;
  return `${systemPrefix}-${String(nextNumber).padStart(3, "0")}`;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const PLAN_ASPECT_RATIO = 1.414;

export default function PlanViewerScreen() {
  const route = useRoute<RouteProp<PlansStackParamList, "PlanViewer">>();
  const navigation = useNavigation<NativeStackNavigationProp<PlansStackParamList>>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { planId, highlightMarkerId } = route.params;
  const { activeProjectId } = useProject();
  const [plan, setPlan] = useState<PlanSheet | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | undefined>(highlightMarkerId);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isCopyMode, setIsCopyMode] = useState(false);
  const [showPlanned, setShowPlanned] = useState(false);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [radialMenuVisible, setRadialMenuVisible] = useState(false);
  const [radialMenuPosition, setRadialMenuPosition] = useState({ x: 0, y: 0 });
  const [pendingMarkerPosition, setPendingMarkerPosition] = useState({ x: 0, y: 0 });

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const containerWidth = SCREEN_WIDTH;
  const containerHeight = containerWidth * PLAN_ASPECT_RATIO;

  useLayoutEffect(() => {
    if (plan && project) {
      navigation.setOptions({
        headerTitle: () => (
          <View style={{ alignItems: "center" }}>
            <ThemedText style={{ fontSize: 12, color: theme.textTertiary }}>
              {project.name}
            </ThemedText>
            <ThemedText style={{ fontSize: 16, fontWeight: "600", color: theme.text }}>
              {plan.floorName} - Rev {plan.revision}
            </ThemedText>
          </View>
        ),
      });
    }
  }, [navigation, plan, project, theme]);

  useEffect(() => {
    loadData();
  }, [planId]);

  useEffect(() => {
    const unsubscribe = syncService.subscribe(planId, (updatedMarkers) => {
      setMarkers(updatedMarkers);
    });
    return () => unsubscribe();
  }, [planId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [planData, markersData] = await Promise.all([
        plansService.getById(planId),
        markersService.getByPlanId(planId),
      ]);
      setPlan(planData);
      setMarkers(markersData);
      
      if (activeProjectId) {
        const projectData = await projectsService.getById(activeProjectId);
        setProject(projectData);
      }
      
      if (highlightMarkerId) {
        const highlightedMarker = markersData.find((m) => m.id === highlightMarkerId);
        if (highlightedMarker) {
          setCurrentPageIndex(highlightedMarker.pageIndex);
          setSelectedMarkerId(highlightMarkerId);
        }
      }
    } catch (error) {
      console.error("Failed to load plan data:", error);
    } finally {
      setLoading(false);
    }
  };
  
  const resetView = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSpring(1);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    savedScale.value = 1;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  }, []);

  const handleMarkerPress = useCallback((marker: Marker) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMarkerId(marker.id);
    navigation.navigate("MarkerDetails", { markerId: marker.id, planId });
  }, [navigation, planId]);

  const handleMarkerLongPress = useCallback((marker: Marker) => {
    if (showPlanned) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSelectedMarkerId(marker.id);
    setIsEditMode(true);
  }, [showPlanned]);

  const handleMarkerMove = useCallback(async (markerId: string, x: number, y: number) => {
    try {
      await markersService.move(markerId, x, y);
      setMarkers((prev) =>
        prev.map((m) => (m.id === markerId ? { ...m, x, y } : m))
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to move marker:", error);
    }
  }, []);

  const handleCopyMarker = useCallback(
    async (sourceMarkerId: string, x: number, y: number) => {
      const sourceMarker = markers.find((m) => m.id === sourceMarkerId);
      if (!sourceMarker) return;

      try {
        const codeHuman = generateCopyCodeHuman(sourceMarker.elementTypeCode, markers);
        const newMarker = await markersService.create({
          planSheetId: planId,
          elementTypeCode: sourceMarker.elementTypeCode,
          x,
          y,
          pageIndex: currentPageIndex,
          statusCode: "planned",
          codeHuman,
          deviationFlag: false,
        });
        
        setMarkers((prev) => [...prev, newMarker]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error("Failed to copy marker:", error);
      }
    },
    [markers, planId, currentPageIndex]
  );

  const handleEmptyPress = useCallback(
    (x: number, y: number) => {
      if (isEditMode) {
        setIsEditMode(false);
        setSelectedMarkerId(undefined);
      } else if (showPlanned) {
        return;
      } else if (isCopyMode && selectedMarkerId) {
        handleCopyMarker(selectedMarkerId, x, y);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        navigation.navigate("AddMarker", { planId, x, y, pageIndex: currentPageIndex });
      }
    },
    [isEditMode, isCopyMode, selectedMarkerId, handleCopyMarker, navigation, planId, currentPageIndex, showPlanned]
  );

  const handleEmptyLongPress = useCallback(
    (x: number, y: number, screenX: number, screenY: number) => {
      if (showPlanned) {
        return;
      }
      if (isFeatureEnabled("RADIAL_MENU_ENABLED")) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setPendingMarkerPosition({ x, y });
        setRadialMenuPosition({ x: screenX, y: screenY });
        setRadialMenuVisible(true);
      }
    },
    [showPlanned]
  );

  const handleRadialMenuSelect = useCallback(
    (system: SystemCode) => {
      setRadialMenuVisible(false);
      navigation.navigate("AddMarker", {
        planId,
        x: pendingMarkerPosition.x,
        y: pendingMarkerPosition.y,
        pageIndex: currentPageIndex,
      });
    },
    [navigation, planId, pendingMarkerPosition, currentPageIndex]
  );

  const handleRadialMenuClose = useCallback(() => {
    setRadialMenuVisible(false);
  }, []);

  const toggleEditMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsEditMode((prev) => !prev);
    if (isEditMode) {
      setSelectedMarkerId(undefined);
    }
    if (isCopyMode) {
      setIsCopyMode(false);
    }
  }, [isEditMode, isCopyMode]);

  const toggleCopyMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsCopyMode((prev) => !prev);
    if (isEditMode) {
      setIsEditMode(false);
    }
  }, [isEditMode]);

  const togglePlannedView = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowPlanned((prev) => !prev);
  }, []);

  const displayMarkers = showPlanned
    ? markers.map((m) => ({
        ...m,
        x: m.plannedX ?? m.x,
        y: m.plannedY ?? m.y,
      }))
    : markers;

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.max(0.5, Math.min(4, savedScale.value * event.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .minPointers(2)
    .onUpdate((event) => {
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      } else {
        scale.value = withSpring(2);
        savedScale.value = 2;
      }
    });

  const composedGesture = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    doubleTapGesture
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  if (loading) {
    return (
      <ThemedView style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  if (!plan) {
    return (
      <ThemedView style={[styles.container, styles.center]}>
        <ThemedText>Plan not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.canvas}>
        <OfflineBadge style={styles.offlineBadge} />
        <View style={styles.canvasArea}>
          <GestureDetector gesture={composedGesture}>
            <Animated.View style={[styles.planWrapper, animatedStyle]}>
              <View style={styles.planFrame}>
                <View
                  style={[
                    styles.planBackground,
                    {
                      width: containerWidth - 32,
                      height: (containerWidth - 32) * PLAN_ASPECT_RATIO,
                    },
                  ]}
                >
                  {plan.imageUri ? (
                    <View style={styles.imageContainer}>
                      <Animated.Image
                        source={{ uri: plan.imageUri }}
                        style={styles.planImage}
                        resizeMode="contain"
                      />
                    </View>
                  ) : plan.pdfUri && isFeatureEnabled("PDF_VIEWER_ENABLED") ? (
                    <PdfViewer
                      uri={plan.pdfUri}
                      initialPage={currentPageIndex}
                      onPageChange={(page) => setCurrentPageIndex(page)}
                      onTap={(x, y) => handleEmptyPress(x, y)}
                    />
                  ) : (
                    <View style={styles.pdfPlaceholder}>
                      <Feather name="file-text" size={64} color="#999" />
                      <ThemedText style={[styles.pdfText, { color: "#666" }]}>
                        {plan.name}
                      </ThemedText>
                      <ThemedText style={{ color: "#888" }}>
                        {plan.floorName} - Rev {plan.revision}
                      </ThemedText>
                      <ThemedText style={{ color: "#888", marginTop: 8 }}>
                        {t("plan.tapToAddMarkers")}
                      </ThemedText>
                    </View>
                  )}

                  <MarkerOverlay
                    markers={displayMarkers}
                    containerWidth={containerWidth - 32}
                    containerHeight={(containerWidth - 32) * PLAN_ASPECT_RATIO}
                    scale={scale.value}
                    offsetX={translateX.value}
                    offsetY={translateY.value}
                    selectedMarkerId={selectedMarkerId}
                    onMarkerPress={handleMarkerPress}
                    onMarkerLongPress={handleMarkerLongPress}
                    onMarkerMove={handleMarkerMove}
                    onEmptyPress={handleEmptyPress}
                    isEditMode={isEditMode && !showPlanned}
                    showPlanned={showPlanned}
                  />
                </View>
              </View>
            </Animated.View>
          </GestureDetector>
        </View>

        <View style={[styles.toolbar, { bottom: insets.bottom + Spacing.lg }]}>
          <View style={[styles.toolbarInner, { backgroundColor: theme.backgroundDefault }]}>
            <Pressable
              style={styles.toolbarButton}
              onPress={resetView}
            >
              <Feather
                name="maximize"
                size={22}
                color={theme.textSecondary}
              />
            </Pressable>
            <View style={[styles.toolbarDivider, { backgroundColor: theme.border }]} />
            <Pressable
              style={[styles.toolbarButton, isEditMode && styles.toolbarButtonActive]}
              onPress={toggleEditMode}
            >
              <Feather
                name="move"
                size={22}
                color={isEditMode ? Colors.light.accent : theme.textSecondary}
              />
            </Pressable>
            <View style={[styles.toolbarDivider, { backgroundColor: theme.border }]} />
            <Pressable
              style={[styles.toolbarButton, isCopyMode && styles.toolbarButtonActive]}
              onPress={toggleCopyMode}
            >
              <Feather
                name="copy"
                size={22}
                color={isCopyMode ? Colors.light.accent : theme.textSecondary}
              />
            </Pressable>
            <View style={[styles.toolbarDivider, { backgroundColor: theme.border }]} />
            <Pressable
              style={[styles.toolbarButton, showPlanned && styles.toolbarButtonActive]}
              onPress={togglePlannedView}
            >
              <Feather
                name={showPlanned ? "eye" : "eye-off"}
                size={22}
                color={showPlanned ? Colors.light.accent : theme.textSecondary}
              />
            </Pressable>
            <View style={[styles.toolbarDivider, { backgroundColor: theme.border }]} />
            <ThemedText style={[styles.markerCount, { color: theme.textSecondary }]}>
              {showPlanned ? t("plan.planned") : t("plan.actual")}
            </ThemedText>
          </View>
        </View>

        {isCopyMode && (
          <View style={[styles.copyHint, { backgroundColor: theme.backgroundDefault, bottom: insets.bottom + Spacing.lg + 56 }]}>
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              {selectedMarkerId ? t("plan.copyHint") : t("plan.selectToCopy")}
            </ThemedText>
          </View>
        )}

        <RadialMenu
          visible={radialMenuVisible}
          centerX={radialMenuPosition.x}
          centerY={radialMenuPosition.y}
          onSelect={handleRadialMenuSelect}
          onClose={handleRadialMenuClose}
        />
      </View>
    </GestureHandlerRootView>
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
  canvas: {
    flex: 1,
    backgroundColor: "#1a1a1e",
  },
  canvasArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  planWrapper: {
    justifyContent: "center",
    alignItems: "center",
  },
  planFrame: {
    backgroundColor: "#fff",
    borderRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 16,
  },
  planBackground: {
    position: "relative",
    backgroundColor: "#fff",
    borderRadius: 4,
    overflow: "hidden",
  },
  imageContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  planImage: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  pdfPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
  },
  pdfText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.md,
  },
  toolbar: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: "center",
  },
  toolbarInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  toolbarButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  toolbarButtonActive: {
    backgroundColor: Colors.light.accent + "20",
  },
  toolbarDivider: {
    width: 1,
    height: 24,
    marginHorizontal: Spacing.md,
  },
  markerCount: {
    fontSize: 14,
  },
  copyHint: {
    position: "absolute",
    alignSelf: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  offlineBadge: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    zIndex: 100,
    elevation: 2,
  },
});
