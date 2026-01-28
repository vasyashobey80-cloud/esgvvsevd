import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors } from "@/constants/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  showPercentage?: boolean;
  animated?: boolean;
}

export function ProgressRing({
  progress,
  size = 80,
  strokeWidth = 8,
  color = Colors.light.success,
  backgroundColor,
  showPercentage = true,
  animated = true,
}: ProgressRingProps) {
  const { theme } = useTheme();
  const animatedProgress = useSharedValue(0);
  
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const center = size / 2;

  useEffect(() => {
    const clampedProgress = Math.min(100, Math.max(0, progress));
    if (animated) {
      animatedProgress.value = withSpring(clampedProgress, {
        damping: 15,
        stiffness: 100,
      });
    } else {
      animatedProgress.value = clampedProgress;
    }
  }, [progress, animated]);

  const animatedCircleProps = useAnimatedProps(() => {
    const strokeDashoffset =
      circumference - (animatedProgress.value / 100) * circumference;
    return {
      strokeDashoffset,
    };
  });

  const percentageStyle = useAnimatedProps(() => ({
    text: `${Math.round(animatedProgress.value)}%`,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={backgroundColor || theme.backgroundSecondary}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            animatedProps={animatedCircleProps}
            strokeLinecap="round"
          />
        </G>
      </Svg>
      {showPercentage ? (
        <View style={styles.percentageContainer}>
          <ThemedText style={styles.percentageText}>
            {Math.round(progress)}%
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

interface MultiProgressRingProps {
  segments: { value: number; color: string }[];
  size?: number;
  strokeWidth?: number;
  backgroundColor?: string;
  centerLabel?: string;
  centerSubLabel?: string;
}

export function MultiProgressRing({
  segments,
  size = 100,
  strokeWidth = 10,
  backgroundColor,
  centerLabel,
  centerSubLabel,
}: MultiProgressRingProps) {
  const { theme } = useTheme();
  
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const center = size / 2;

  const total = segments.reduce((sum, seg) => sum + seg.value, 0);
  let accumulatedOffset = 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={backgroundColor || theme.backgroundSecondary}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {segments.map((segment, index) => {
            const segmentLength = (segment.value / 100) * circumference;
            const offset = circumference - accumulatedOffset - segmentLength;
            accumulatedOffset += segmentLength;
            
            return (
              <Circle
                key={index}
                cx={center}
                cy={center}
                r={radius}
                stroke={segment.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                strokeDashoffset={-accumulatedOffset + segmentLength}
                strokeLinecap="round"
              />
            );
          })}
        </G>
      </Svg>
      {(centerLabel || centerSubLabel) ? (
        <View style={styles.percentageContainer}>
          {centerLabel ? (
            <ThemedText style={styles.centerLabel}>{centerLabel}</ThemedText>
          ) : null}
          {centerSubLabel ? (
            <ThemedText style={[styles.centerSubLabel, { color: theme.textSecondary }]}>
              {centerSubLabel}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  percentageContainer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  percentageText: {
    fontSize: 16,
    fontWeight: "700",
  },
  centerLabel: {
    fontSize: 20,
    fontWeight: "700",
  },
  centerSubLabel: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
  },
});
