import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Text as SvgText, Path } from "react-native-svg";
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
  onMarkerPress?: (marker: Marker) => void;
  onMarkerLongPress?: (marker: Marker) => void;
  onMarkerMove?: (markerId: string, x: number, y: number) => void;
  isEditMode?: boolean;
  showPlanned?: boolean;
}

const MARKER_SIZE = 28;
const PIN_HEIGHT = 36;

const getSystemColor = (elementTypeCode: string): string => {
  const elementType = getElementType(elementTypeCode);
  if (!elementType) return "#6B7280";
  return SystemColors[elementType.system] || "#6B7280";
};

const getStatusOpacity = (statusCode: string): number => {
  switch (statusCode) {
    case "planned":
      return 0.6;
    case "completed":
      return 1.0;
    case "issue":
      return 1.0;
    default:
      return 0.8;
  }
};

const getStatusStroke = (statusCode: string): string => {
  if (statusCode === "issue") return Colors.light.error;
  if (statusCode === "completed") return Colors.light.success;
  return "transparent";
};

interface MarkerPinProps {
  marker: Marker;
  x: number;
  y: number;
  isSelected: boolean;
  inverseScale: number;
  onPress?: () => void;
  onLongPress?: () => void;
  onMove?: (newX: number, newY: number) => void;
  isEditMode?: boolean;
  containerWidth: number;
  containerHeight: number;
  showPlanned?: boolean;
}

function MarkerPin({
  marker,
  x,
  y,
  isSelected,
  inverseScale,
  onPress,
  onLongPress,
  onMove,
  isEditMode,
  containerWidth,
  containerHeight,
  showPlanned,
}: MarkerPinProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const color = getSystemColor(marker.elementTypeCode);
  const opacity = getStatusOpacity(marker.statusCode);
  const strokeColor = getStatusStroke(marker.statusCode);
  const shortCode = marker.codeHuman.slice(-3);

  const size = isSelected ? MARKER_SIZE + 6 : MARKER_SIZE;
  const height = isSelected ? PIN_HEIGHT + 6 : PIN_HEIGHT;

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
      { scale: isDragging.value ? 1.15 : 1 },
    ],
  }));

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View
        style={[
          styles.markerContainer,
          {
            left: x,
            top: y,
            transform: [
              { translateX: -size / 2 },
              { translateY: -height },
              { scale: inverseScale },
            ],
          },
          animatedStyle,
        ]}
      >
        <Svg width={size} height={height} viewBox={`0 0 ${size} ${height}`}>
          <Path
            d={`M${size / 2} ${height} 
               L${size * 0.35} ${size * 0.85} 
               A${size / 2 - 1} ${size / 2 - 1} 0 1 1 ${size * 0.65} ${size * 0.85} 
               Z`}
            fill={color}
            fillOpacity={opacity}
            stroke={isSelected ? Colors.light.accent : strokeColor}
            strokeWidth={isSelected ? 3 : strokeColor === "transparent" ? 0 : 2}
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={size / 2 - 6}
            fill="rgba(255,255,255,0.9)"
          />
          <SvgText
            x={size / 2}
            y={size / 2 + 4}
            fontSize={10}
            fontWeight="bold"
            fill={color}
            textAnchor="middle"
          >
            {shortCode}
          </SvgText>
        </Svg>
        {marker.deviationFlag ? (
          <View style={[styles.deviationBadge, { right: -2, top: -2 }]} />
        ) : null}
        {showPlanned !== undefined ? (
          <View
            style={[
              styles.modeIndicator,
              {
                backgroundColor: showPlanned ? "#3B82F6" : "#F59E0B",
                left: -4,
                top: 2,
              },
            ]}
          />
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
  onMarkerPress,
  onMarkerLongPress,
  onMarkerMove,
  isEditMode,
  showPlanned,
}: MarkerOverlayProps) {
  const inverseScale = Math.max(0.5, Math.min(1.5, 1 / zoomScale));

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
          <MarkerPin
            key={marker.id}
            marker={marker}
            x={pixelX}
            y={pixelY}
            isSelected={marker.id === selectedMarkerId}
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
            showPlanned={showPlanned}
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
  markerContainer: {
    position: "absolute",
  },
  deviationBadge: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.warning,
    borderWidth: 2,
    borderColor: "white",
  },
  modeIndicator: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "white",
  },
});
