import React, { useCallback } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import Svg, { Circle, G, Text as SvgText } from "react-native-svg";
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
import { getElementType, ELEMENT_TYPES } from "@/lib/data";
import { Colors, SystemColors } from "@/constants/theme";

interface MarkerOverlayProps {
  markers: Marker[];
  containerWidth: number;
  containerHeight: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  selectedMarkerId?: string;
  onMarkerPress?: (marker: Marker) => void;
  onMarkerLongPress?: (marker: Marker) => void;
  onMarkerMove?: (markerId: string, x: number, y: number) => void;
  onEmptyPress?: (x: number, y: number) => void;
  isEditMode?: boolean;
  showPlanned?: boolean;
}

const MARKER_RADIUS = 14;
const SELECTED_MARKER_RADIUS = 18;

const getSystemColor = (elementTypeCode: string): string => {
  const elementType = getElementType(elementTypeCode);
  if (!elementType) return "#6B7280";

  return SystemColors[elementType.system] || "#6B7280";
};

const getStatusOpacity = (statusCode: string): number => {
  switch (statusCode) {
    case "planned":
      return 0.5;
    case "completed":
      return 1.0;
    case "issue":
      return 1.0;
    default:
      return 0.75;
  }
};

const getStatusStroke = (statusCode: string): string => {
  if (statusCode === "issue") return Colors.light.error;
  if (statusCode === "completed") return Colors.light.success;
  return "transparent";
};

interface MarkerDotProps {
  marker: Marker;
  x: number;
  y: number;
  isSelected: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onMove?: (newX: number, newY: number) => void;
  isEditMode?: boolean;
  containerWidth: number;
  containerHeight: number;
  showPlanned?: boolean;
}

const PLANNED_INDICATOR_COLOR = "#3B82F6";
const ACTUAL_INDICATOR_COLOR = "#F59E0B";

function MarkerDot({
  marker,
  x,
  y,
  isSelected,
  onPress,
  onLongPress,
  onMove,
  isEditMode,
  containerWidth,
  containerHeight,
  showPlanned,
}: MarkerDotProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const color = getSystemColor(marker.elementTypeCode);
  const opacity = getStatusOpacity(marker.statusCode);
  const strokeColor = getStatusStroke(marker.statusCode);
  const radius = isSelected ? SELECTED_MARKER_RADIUS : MARKER_RADIUS;

  const panGesture = Gesture.Pan()
    .enabled(isEditMode === true)
    .onStart(() => {
      isDragging.value = true;
    })
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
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
      { scale: isDragging.value ? 1.2 : 1 },
    ],
  }));

  const elementType = getElementType(marker.elementTypeCode);
  const shortCode = marker.codeHuman.slice(-3);

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View
        style={[
          styles.markerContainer,
          { left: x - radius, top: y - radius },
          animatedStyle,
        ]}
      >
        <Svg width={radius * 2} height={radius * 2}>
          <Circle
            cx={radius}
            cy={radius}
            r={radius - 2}
            fill={color}
            fillOpacity={opacity}
            stroke={strokeColor}
            strokeWidth={strokeColor === "transparent" ? 0 : 2}
          />
          {showPlanned !== undefined ? (
            <Circle
              cx={radius}
              cy={radius}
              r={radius + 1}
              fill="none"
              stroke={showPlanned ? PLANNED_INDICATOR_COLOR : ACTUAL_INDICATOR_COLOR}
              strokeWidth={2}
              strokeDasharray={showPlanned ? "4,2" : undefined}
            />
          ) : null}
          {isSelected ? (
            <Circle
              cx={radius}
              cy={radius}
              r={radius - 1}
              fill="none"
              stroke={Colors.light.accent}
              strokeWidth={3}
            />
          ) : null}
          <SvgText
            x={radius}
            y={radius + 4}
            fontSize={10}
            fontWeight="bold"
            fill="white"
            textAnchor="middle"
          >
            {shortCode}
          </SvgText>
        </Svg>
        {marker.deviationFlag ? (
          <View style={styles.deviationBadge} />
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

export function MarkerOverlay({
  markers,
  containerWidth,
  containerHeight,
  scale,
  offsetX,
  offsetY,
  selectedMarkerId,
  onMarkerPress,
  onMarkerLongPress,
  onMarkerMove,
  onEmptyPress,
  isEditMode,
  showPlanned,
}: MarkerOverlayProps) {
  const handleBackgroundPress = useCallback(
    (event: { nativeEvent: { locationX: number; locationY: number } }) => {
      if (!onEmptyPress) return;
      const { locationX, locationY } = event.nativeEvent;
      const normalizedX = (locationX - offsetX) / (containerWidth * scale);
      const normalizedY = (locationY - offsetY) / (containerHeight * scale);
      if (normalizedX >= 0 && normalizedX <= 1 && normalizedY >= 0 && normalizedY <= 1) {
        onEmptyPress(normalizedX, normalizedY);
      }
    },
    [containerWidth, containerHeight, scale, offsetX, offsetY, onEmptyPress]
  );

  return (
    <Pressable
      style={[
        styles.overlay,
        { width: containerWidth * scale, height: containerHeight * scale },
      ]}
      onPress={handleBackgroundPress}
    >
      {markers.map((marker) => {
        const pixelX = marker.x * containerWidth * scale + offsetX;
        const pixelY = marker.y * containerHeight * scale + offsetY;

        return (
          <MarkerDot
            key={marker.id}
            marker={marker}
            x={pixelX}
            y={pixelY}
            isSelected={marker.id === selectedMarkerId}
            onPress={() => onMarkerPress?.(marker)}
            onLongPress={() => onMarkerLongPress?.(marker)}
            onMove={
              onMarkerMove
                ? (newX, newY) => onMarkerMove(marker.id, newX, newY)
                : undefined
            }
            isEditMode={isEditMode}
            containerWidth={containerWidth * scale}
            containerHeight={containerHeight * scale}
            showPlanned={showPlanned}
          />
        );
      })}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  markerContainer: {
    position: "absolute",
  },
  deviationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.warning,
    borderWidth: 2,
    borderColor: "white",
  },
});
