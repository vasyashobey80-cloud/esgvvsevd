import React, { useState, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Dimensions,
  ActivityIndicator,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { Image } from "expo-image";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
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
import { OfflineBadge } from "@/components/OfflineBadge";
import { FilterBar } from "@/components/FilterBar";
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
  const [currentZoom, setCurrentZoom] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSystems, setActiveSystems] = useState<SystemCode[]>([
    "POWER", "LAN", "WIFI", "CCTV", "ALARM", "IPVD", "AV", "GEN"
  ]);
  const [activeStatuses, setActiveStatuses] = useState<string[]>([
    "planned", "in_progress", "completed", "issue"
  ]);
  const [showDeviationsOnly, setShowDeviationsOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedMarkerIds, setSelectedMarkerIds] = useState<Set<string>>(new Set());

  const planViewRef = useRef<View>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const planWidth = SCREEN_WIDTH - 32;
  const planHeight = planWidth * PLAN_ASPECT_RATIO;

  const handleSharePlan = useCallback(async () => {
    if (!planViewRef.current || isSharing) return;
    
    setIsSharing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        if (Platform.OS === "web") {
          Alert.alert(t("share.unavailable"), t("share.webUnavailable"));
        }
        setIsSharing(false);
        return;
      }

      const uri = await captureRef(planViewRef, {
        format: "png",
        quality: 0.9,
        result: "tmpfile",
      });

      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: plan?.name || t("plan.share"),
        UTI: "public.png",
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Share failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, plan]);

  useLayoutEffect(() => {
    if (plan) {
      navigation.setOptions({
        headerTitle: () => (
          <View style={{ alignItems: "center", flex: 1 }}>
            <ThemedText 
              style={{ fontSize: 15, fontWeight: "600", color: theme.text }}
              numberOfLines={1}
            >
              {plan.name}
            </ThemedText>
            {project ? (
              <ThemedText style={{ fontSize: 11, color: theme.textTertiary }}>
                {plan.floorName} - Rev {plan.revision}
              </ThemedText>
            ) : null}
          </View>
        ),
        headerRight: () => (
          <View style={{ flexDirection: "row", gap: 16, marginRight: 8 }}>
            <Pressable onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowFilters((prev) => !prev);
            }}>
              <Feather 
                name="filter" 
                size={22} 
                color={showFilters ? Colors.light.accent : theme.text} 
              />
            </Pressable>
            <Pressable onPress={handleSharePlan} disabled={isSharing}>
              <Feather 
                name="share" 
                size={22} 
                color={isSharing ? theme.textTertiary : theme.text} 
              />
            </Pressable>
            <Pressable onPress={() => {}}>
              <Feather name="list" size={22} color={theme.text} />
            </Pressable>
          </View>
        ),
      });
    }
  }, [navigation, plan, project, theme, showFilters, handleSharePlan, isSharing]);

  useEffect(() => {
    loadPlanData();
  }, [planId]);

  useEffect(() => {
    const unsubscribe = syncService.subscribe(planId, (updatedMarkers) => {
      setMarkers(updatedMarkers);
    });
    return () => unsubscribe();
  }, [planId]);

  const loadPlanData = async () => {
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

  const toggleMarkerSelection = useCallback((markerId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMarkerIds((prev) => {
      const next = new Set(prev);
      if (next.has(markerId)) {
        next.delete(markerId);
      } else {
        next.add(markerId);
      }
      return next;
    });
  }, []);

  const handleMarkerPress = useCallback((marker: Marker) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (isMultiSelectMode) {
      toggleMarkerSelection(marker.id);
      return;
    }
    
    setSelectedMarkerId(marker.id);
    navigation.navigate("MarkerDetails", { markerId: marker.id, planId });
  }, [navigation, planId, isMultiSelectMode, toggleMarkerSelection]);

  const handleMarkerLongPress = useCallback((marker: Marker) => {
    if (showPlanned) return;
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
    (normalizedX: number, normalizedY: number) => {
      if (isCopyMode && selectedMarkerId) {
        handleCopyMarker(selectedMarkerId, normalizedX, normalizedY);
        return;
      }

      if (isEditMode) {
        setIsEditMode(false);
        setSelectedMarkerId(undefined);
        return;
      }

      setPendingMarkerPosition({ x: normalizedX, y: normalizedY });
      const screenX = normalizedX * planWidth + 16;
      const screenY = normalizedY * planHeight + insets.top + 60;
      setRadialMenuPosition({ x: screenX, y: screenY });
      setRadialMenuVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    [isCopyMode, selectedMarkerId, isEditMode, handleCopyMarker, planWidth, planHeight, insets.top]
  );

  const handleLongPress = useCallback(
    (normalizedX: number, normalizedY: number, screenX: number, screenY: number) => {
      if (showPlanned) return;
      setPendingMarkerPosition({ x: normalizedX, y: normalizedY });
      setRadialMenuPosition({ x: screenX, y: screenY });
      setRadialMenuVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    },
    [showPlanned]
  );

  const handleRadialMenuSelect = useCallback(
    async (systemCode: SystemCode) => {
      setRadialMenuVisible(false);
      
      const systemElementTypes: Record<SystemCode, string> = {
        POWER: "outlet_single",
        LAN: "lan_outlet",
        WIFI: "wifi_ap",
        CCTV: "camera_dome",
        ALARM: "motion_sensor",
        IPVD: "intercom_indoor",
        AV: "speaker",
        GEN: "junction_box",
      };

      const elementTypeCode = systemElementTypes[systemCode];
      const codeHuman = generateCopyCodeHuman(elementTypeCode, markers);

      try {
        const newMarker = await markersService.create({
          planSheetId: planId,
          elementTypeCode,
          x: pendingMarkerPosition.x,
          y: pendingMarkerPosition.y,
          pageIndex: currentPageIndex,
          statusCode: "planned",
          codeHuman,
          deviationFlag: false,
        });

        setMarkers((prev) => [...prev, newMarker]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error("Failed to create marker:", error);
      }
    },
    [markers, planId, pendingMarkerPosition, currentPageIndex]
  );

  const handleRadialMenuClose = useCallback(() => {
    setRadialMenuVisible(false);
  }, []);

  const toggleEditMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsEditMode((prev) => !prev);
    if (isCopyMode) setIsCopyMode(false);
  }, [isCopyMode]);

  const toggleCopyMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsCopyMode((prev) => !prev);
    if (isEditMode) setIsEditMode(false);
  }, [isEditMode]);

  const togglePlannedView = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowPlanned((prev) => !prev);
    if (isEditMode) setIsEditMode(false);
  }, [isEditMode]);

  const toggleMultiSelectMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsMultiSelectMode((prev) => {
      if (prev) {
        setSelectedMarkerIds(new Set());
      }
      return !prev;
    });
  }, []);

  const pageMarkers = markers.filter((m) => m.pageIndex === currentPageIndex);
  
  const displayMarkers = pageMarkers.filter((m) => {
    const elementType = getElementType(m.elementTypeCode);
    const system = elementType?.system || "GEN";
    
    if (!activeSystems.includes(system)) return false;
    if (!activeStatuses.includes(m.statusCode)) return false;
    if (showDeviationsOnly && !m.deviationFlag) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesCode = m.codeHuman.toLowerCase().includes(query);
      const matchesNotes = m.notes?.toLowerCase().includes(query);
      if (!matchesCode && !matchesNotes) return false;
    }
    return true;
  });

  const selectAllVisible = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMarkerIds(new Set(displayMarkers.map((m) => m.id)));
  }, [displayMarkers]);

  const clearSelection = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMarkerIds(new Set());
  }, []);

  const handleBatchStatusChange = useCallback(async (newStatus: string) => {
    if (selectedMarkerIds.size === 0) return;
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    const updatePromises = Array.from(selectedMarkerIds).map((id) =>
      markersService.update(id, { statusCode: newStatus })
    );
    
    try {
      await Promise.all(updatePromises);
      setMarkers((prev) =>
        prev.map((m) =>
          selectedMarkerIds.has(m.id) ? { ...m, statusCode: newStatus } : m
        )
      );
      setSelectedMarkerIds(new Set());
      setIsMultiSelectMode(false);
    } catch (error) {
      console.error("Batch status update failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [selectedMarkerIds]);

  const handleSystemToggle = useCallback((system: SystemCode) => {
    setActiveSystems((prev) =>
      prev.includes(system)
        ? prev.filter((s) => s !== system)
        : [...prev, system]
    );
  }, []);

  const handleStatusToggle = useCallback((status: string) => {
    setActiveStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  }, []);

  const handleDeviationToggle = useCallback(() => {
    setShowDeviationsOnly((prev) => !prev);
  }, []);

  const clampTranslation = (tx: number, ty: number, s: number) => {
    'worklet';
    const maxTx = Math.max(0, (planWidth * s - SCREEN_WIDTH) / 2 + 50);
    const maxTy = Math.max(0, (planHeight * s - SCREEN_HEIGHT) / 2 + 100);
    return {
      x: Math.max(-maxTx, Math.min(maxTx, tx)),
      y: Math.max(-maxTy, Math.min(maxTy, ty)),
    };
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const oldScale = savedScale.value;
      const newScale = Math.max(0.5, Math.min(5, oldScale * event.scale));
      const focalX = event.focalX;
      const focalY = event.focalY;
      
      const newTx = focalX - (focalX - savedTranslateX.value) * (newScale / oldScale);
      const newTy = focalY - (focalY - savedTranslateY.value) * (newScale / oldScale);
      
      scale.value = newScale;
      translateX.value = newTx;
      translateY.value = newTy;
    })
    .onEnd(() => {
      if (scale.value < 1) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(setCurrentZoom)(1);
      } else {
        savedScale.value = scale.value;
        const clamped = clampTranslation(translateX.value, translateY.value, scale.value);
        translateX.value = withSpring(clamped.x);
        translateY.value = withSpring(clamped.y);
        savedTranslateX.value = clamped.x;
        savedTranslateY.value = clamped.y;
        runOnJS(setCurrentZoom)(scale.value);
      }
    });

  const panGesture = Gesture.Pan()
    .minPointers(1)
    .maxPointers(2)
    .onUpdate((event) => {
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      const clamped = clampTranslation(translateX.value, translateY.value, scale.value);
      translateX.value = withSpring(clamped.x);
      translateY.value = withSpring(clamped.y);
      savedTranslateX.value = clamped.x;
      savedTranslateY.value = clamped.y;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((event) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const focalX = event.x;
      const focalY = event.y;
      
      if (scale.value > 1.5) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(setCurrentZoom)(1);
      } else {
        const oldScale = scale.value;
        const newScale = 2.5;
        const newTx = focalX - (focalX - translateX.value) * (newScale / oldScale);
        const newTy = focalY - (focalY - translateY.value) * (newScale / oldScale);
        const clamped = clampTranslation(newTx, newTy, newScale);
        
        scale.value = withSpring(newScale);
        translateX.value = withSpring(clamped.x);
        translateY.value = withSpring(clamped.y);
        savedScale.value = newScale;
        savedTranslateX.value = clamped.x;
        savedTranslateY.value = clamped.y;
        runOnJS(setCurrentZoom)(newScale);
      }
    });

  const handleTapCallback = useCallback((x: number, y: number) => {
    const normalizedX = (x - 16) / planWidth;
    const normalizedY = (y - 16) / planHeight;
    if (normalizedX >= 0 && normalizedX <= 1 && normalizedY >= 0 && normalizedY <= 1) {
      handleEmptyPress(normalizedX, normalizedY);
    }
  }, [planWidth, planHeight, handleEmptyPress]);

  const handleLongPressCallback = useCallback((x: number, y: number, absX: number, absY: number) => {
    const normalizedX = (x - 16) / planWidth;
    const normalizedY = (y - 16) / planHeight;
    if (normalizedX >= 0 && normalizedX <= 1 && normalizedY >= 0 && normalizedY <= 1) {
      handleLongPress(normalizedX, normalizedY, absX, absY);
    }
  }, [planWidth, planHeight, handleLongPress]);

  const singleTapGesture = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd((event) => {
      runOnJS(handleTapCallback)(event.x, event.y);
    });

  const longPressGesture = Gesture.LongPress()
    .minDuration(400)
    .onEnd((event) => {
      runOnJS(handleLongPressCallback)(event.x, event.y, event.absoluteX, event.absoluteY);
    });

  const composedGesture = Gesture.Race(
    Gesture.Simultaneous(pinchGesture, panGesture),
    Gesture.Exclusive(doubleTapGesture, longPressGesture, singleTapGesture)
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
        <ActivityIndicator size="large" color={theme.accent} />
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

  const planImageUri = plan.imageUri || plan.pdfUri;

  const todayDate = new Date().toISOString().split('T')[0];

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={[styles.canvas, { backgroundColor: theme.backgroundSecondary }]}>
        <OfflineBadge style={styles.offlineBadge} />
        
        {showFilters ? (
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeSystems={activeSystems}
            onSystemToggle={handleSystemToggle}
            activeStatuses={activeStatuses}
            onStatusToggle={handleStatusToggle}
            showDeviationsOnly={showDeviationsOnly}
            onDeviationToggle={handleDeviationToggle}
            markerCount={pageMarkers.length}
            filteredCount={displayMarkers.length}
          />
        ) : null}
        
        <View style={styles.canvasArea}>
          <GestureDetector gesture={composedGesture}>
            <Animated.View style={[styles.planWrapper, animatedStyle]}>
              <View ref={planViewRef} collapsable={false} style={[styles.planFrame, { width: planWidth, height: planHeight }]}>
                {planImageUri ? (
                  <Image
                    source={{ uri: planImageUri }}
                    style={styles.planImage}
                    contentFit="contain"
                    transition={200}
                    cachePolicy="memory-disk"
                    placeholder={{ blurhash: "L6PZfSi_.AyE_3t7t7R**0o#DgR4" }}
                    placeholderContentFit="contain"
                  />
                ) : (
                  <View style={styles.placeholder}>
                    <Feather name="file-text" size={48} color="#9CA3AF" />
                    <ThemedText style={styles.placeholderText}>
                      {plan.name}
                    </ThemedText>
                  </View>
                )}
                
                <MarkerOverlay
                  markers={displayMarkers}
                  containerWidth={planWidth}
                  containerHeight={planHeight}
                  zoomScale={currentZoom}
                  selectedMarkerId={selectedMarkerId}
                  selectedMarkerIds={selectedMarkerIds}
                  isMultiSelectMode={isMultiSelectMode}
                  onMarkerPress={handleMarkerPress}
                  onMarkerLongPress={handleMarkerLongPress}
                  onMarkerMove={handleMarkerMove}
                  isEditMode={isEditMode && !showPlanned}
                  showPlanned={showPlanned}
                />
              </View>
            </Animated.View>
          </GestureDetector>
        </View>

        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
          <View style={[styles.bottomBarContent, { backgroundColor: theme.backgroundDefault }]}>
            <Pressable style={styles.dateSelector}>
              <ThemedText style={styles.dateText}>{todayDate}</ThemedText>
              <Feather name="chevron-up" size={16} color={theme.text} />
            </Pressable>
            
            <View style={styles.bottomActions}>
              <Pressable style={styles.actionButton} onPress={resetView}>
                <Feather name="maximize-2" size={20} color={theme.textSecondary} />
              </Pressable>
              <Pressable 
                style={[styles.actionButton, isEditMode && styles.actionButtonActive]} 
                onPress={toggleEditMode}
              >
                <Feather name="move" size={20} color={isEditMode ? Colors.light.accent : theme.textSecondary} />
              </Pressable>
              <Pressable 
                style={[styles.actionButton, isCopyMode && styles.actionButtonActive]} 
                onPress={toggleCopyMode}
              >
                <Feather name="copy" size={20} color={isCopyMode ? Colors.light.accent : theme.textSecondary} />
              </Pressable>
              <Pressable 
                style={[styles.actionButton, isMultiSelectMode && styles.actionButtonActive]} 
                onPress={toggleMultiSelectMode}
              >
                <Feather name="check-square" size={20} color={isMultiSelectMode ? Colors.light.accent : theme.textSecondary} />
              </Pressable>
              <Pressable style={styles.fabButton}>
                <Feather name="chevron-up" size={24} color="#fff" />
              </Pressable>
            </View>
          </View>
        </View>

        {isMultiSelectMode && (
          <View style={[styles.multiSelectBar, { backgroundColor: theme.backgroundDefault, bottom: insets.bottom + 70 }]}>
            <View style={styles.multiSelectInfo}>
              <ThemedText style={[styles.multiSelectCount, { color: Colors.light.accent }]}>
                {selectedMarkerIds.size}
              </ThemedText>
              <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
                {t("plan.selected")}
              </ThemedText>
            </View>
            <View style={styles.multiSelectActions}>
              <Pressable 
                style={[styles.multiSelectButton, { opacity: selectedMarkerIds.size === 0 ? 0.5 : 1 }]}
                onPress={() => handleBatchStatusChange("completed")}
                disabled={selectedMarkerIds.size === 0}
              >
                <Feather name="check" size={16} color={Colors.light.success} />
              </Pressable>
              <Pressable 
                style={[styles.multiSelectButton, { opacity: selectedMarkerIds.size === 0 ? 0.5 : 1 }]}
                onPress={() => handleBatchStatusChange("in_progress")}
                disabled={selectedMarkerIds.size === 0}
              >
                <Feather name="clock" size={16} color={Colors.light.warning} />
              </Pressable>
              <Pressable style={styles.multiSelectButton} onPress={selectAllVisible}>
                <Feather name="check-circle" size={16} color={theme.text} />
              </Pressable>
              <Pressable style={styles.multiSelectButton} onPress={clearSelection}>
                <Feather name="x" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>
        )}

        {isCopyMode && !isMultiSelectMode ? (
          <View style={[styles.copyHint, { backgroundColor: theme.backgroundDefault, bottom: insets.bottom + 70 }]}>
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              {selectedMarkerId ? t("plan.copyHint") : t("plan.selectToCopy")}
            </ThemedText>
          </View>
        ) : null}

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
    overflow: "hidden",
  },
  planImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
  },
  placeholderText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: Spacing.md,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: "#888",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomBarContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
  },
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: 6,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "500",
  },
  bottomActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  actionButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  actionButtonActive: {
    backgroundColor: Colors.light.accent + "20",
  },
  fabButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.accent,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: Spacing.sm,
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
    elevation: 2,
  },
  multiSelectBar: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
    gap: Spacing.lg,
  },
  multiSelectInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  multiSelectCount: {
    fontSize: 18,
    fontWeight: "700",
  },
  multiSelectActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  multiSelectButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  offlineBadge: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    zIndex: 100,
  },
});
