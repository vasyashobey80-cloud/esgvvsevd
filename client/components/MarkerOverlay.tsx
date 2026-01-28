import React from "react";
import { StyleSheet, View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import { scheduleOnRN } from "@/utils/worklets";
import type { Marker } from "@/lib/data";
import { getElementType } from "@/lib/data";
import { Colors, SystemColors } from "@/constants/theme";

interface MarkerOverlayProps {
  markers: Marker[];
  containerWidth: number;
  containerHeight: number;
  zoomScale: number;
  selectedMarkerId?: string;
  selectedMarkerIds?: Set<string>;
  isMultiSelectMode?: boolean;
  onMarkerPress?: (marker: Marker) => void;
  onMarkerLongPress?: (marker: Marker) => void;
  onMarkerMove?: (markerId: string, x: number, y: number) => void;
  isEditMode?: boolean;
  showPlanned?: boolean;
}

const getSystemColor = (elementTypeCode: string): string => {
  const elementType = getElementType(elementTypeCode);
  if (!elementType) return "#6B7280";
  return SystemColors[elementType.system] || "#6B7280";
};

const getStatusBorderColor = (statusCode: string): string => {
  if (statusCode === "issue") return Colors.light.error;
  if (statusCode === "completed") return Colors.light.success;
  return "transparent";
};

interface MarkerTagProps {
  marker: Marker;
  x: number;
  y: number;
  isSelected: boolean;
  isMultiSelected?: boolean;
  inverseScale: number;
  onPress?: () => void;
  onLongPress?: () => void;
  onMove?: (newX: number, newY: number) => void;
  isEditMode?: boolean;
  containerWidth: number;
  containerHeight: number;
}

function MarkerTag({
  marker,
  x,
  y,
  isSelected,
  isMultiSelected,
  inverseScale,
  onPress,
  onLongPress,
  onMove,
  isEditMode,
  containerWidth,
  containerHeight,
}: MarkerTagProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const color = getSystemColor(marker.elementTypeCode);
  const borderColor = getStatusBorderColor(marker.statusCode);
  const label = marker.codeHuman;

  const panGesture = Gesture.Pan()
    .enabled(isEditMode === true)
    .onStart(() => {
      isDragging.value = true;
    })
    .onUpdate((event) => {
      translateX.value = event.translationX * inverseScale;
      translateY.value = event.translationY * inverseScale;
    })
    .onEnd(() => {
      isDragging.value = false;
      const newX = (x + translateX.value) / containerWidth;
      const newY = (y + translateY.value) / containerHeight;
      const clampedX = Math.max(0, Math.min(1, newX));
      const clampedY = Math.max(0, Math.min(1, newY));
      if (onMove) {
        scheduleOnRN(onMove, clampedX, clampedY);
      }
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
    });

  const tapGesture = Gesture.Tap().onEnd(() => {
    if (onPress) {
      scheduleOnRN(onPress);
    }
  });

  const longPressGesture = Gesture.LongPress()
    .minDuration(500)
    .onEnd(() => {
      if (onLongPress) {
        scheduleOnRN(onLongPress);
      }
    });

  const composedGesture = Gesture.Race(
    panGesture,
    Gesture.Exclusive(longPressGesture, tapGesture)
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: isDragging.value ? 1.1 : 1 },
    ],
    opacity: isDragging.value ? 0.9 : 1,
  }));

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View
        style={[
          styles.tagContainer,
          {
            left: x,
            top: y,
            transform: [
              { translateX: -22 },
              { translateY: -11 },
              { scale: inverseScale },
            ],
            backgroundColor: color,
            borderColor: isMultiSelected ? Colors.light.accent : isSelected ? Colors.light.accent : borderColor,
            borderWidth: isMultiSelected ? 2.5 : isSelected ? 2 : borderColor !== "transparent" ? 1.5 : 0,
          },
          animatedStyle,
        ]}
      >
        <Text style={styles.tagLabel} numberOfLines={1}>
          {label}
        </Text>
        {marker.deviationFlag ? (
          <View style={styles.deviationDot} />
        ) : null}
        {isMultiSelected ? (
          <View style={styles.multiSelectCheck}>
            <Text style={styles.checkmark}>✓</Text>
          </View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

export function MarkerOverlay({
  markers,
  containerWidth,
  containerHeight,
  zoomScale,
  selectedMarkerId,
  selectedMarkerIds,
  isMultiSelectMode,
  onMarkerPress,
  onMarkerLongPress,
  onMarkerMove,
  isEditMode,
  showPlanned,
}: MarkerOverlayProps) {
  const inverseScale = Math.max(0.8, Math.min(1.4, 1 / zoomScale));

  return (
    <View
      style={[
        styles.overlay,
        { width: containerWidth, height: containerHeight },
      ]}
      pointerEvents="box-none"
    >
      {markers.map((marker) => {
        const displayX = showPlanned ? (marker.plannedX ?? marker.x) : marker.x;
        const displayY = showPlanned ? (marker.plannedY ?? marker.y) : marker.y;
        const pixelX = displayX * containerWidth;
        const pixelY = displayY * containerHeight;

        return (
          <MarkerTag
            key={marker.id}
            marker={marker}
            x={pixelX}
            y={pixelY}
            isSelected={marker.id === selectedMarkerId}
            isMultiSelected={isMultiSelectMode && selectedMarkerIds?.has(marker.id)}
            inverseScale={inverseScale}
            onPress={() => onMarkerPress?.(marker)}
            onLongPress={() => onMarkerLongPress?.(marker)}
            onMove={
              onMarkerMove
                ? (newX, newY) => onMarkerMove(marker.id, newX, newY)
                : undefined
            }
            isEditMode={isEditMode}
            containerWidth={containerWidth}
            containerHeight={containerHeight}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  tagContainer: {
    position: "absolute",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    minWidth: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  tagLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  deviationDot: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.warning,
    borderWidth: 1.5,
    borderColor: "white",
  },
  multiSelectCheck: {
    position: "absolute",
    top: -6,
    left: -6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.light.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "white",
  },
  checkmark: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
