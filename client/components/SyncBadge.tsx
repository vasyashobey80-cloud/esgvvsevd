import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors } from "@/constants/theme";

interface SyncBadgeProps {
  isSyncing: boolean;
  lastSyncTime?: Date | null;
  pendingChanges?: number;
}

export function SyncBadge({
  isSyncing,
  lastSyncTime,
  pendingChanges = 0,
}: SyncBadgeProps) {
  const { theme } = useTheme();
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isSyncing) {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
      pulse.value = withRepeat(
        withTiming(1.1, { duration: 500 }),
        -1,
        true
      );
    } else {
      rotation.value = withTiming(0, { duration: 200 });
      pulse.value = withTiming(1, { duration: 200 });
    }
  }, [isSyncing]);

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: pulse.value },
    ],
  }));

  const formatLastSync = () => {
    if (!lastSyncTime) return "Never";
    const now = new Date();
    const diff = now.getTime() - lastSyncTime.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (seconds < 60) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return lastSyncTime.toLocaleDateString();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isSyncing
            ? Colors.light.accent + "20"
            : pendingChanges > 0
            ? Colors.light.warning + "20"
            : Colors.light.success + "20",
        },
      ]}
    >
      <Animated.View style={animatedIconStyle}>
        <Feather
          name={isSyncing ? "refresh-cw" : pendingChanges > 0 ? "cloud-off" : "cloud"}
          size={14}
          color={
            isSyncing
              ? Colors.light.accent
              : pendingChanges > 0
              ? Colors.light.warning
              : Colors.light.success
          }
        />
      </Animated.View>
      <ThemedText
        style={[
          styles.text,
          {
            color: isSyncing
              ? Colors.light.accent
              : pendingChanges > 0
              ? Colors.light.warning
              : Colors.light.success,
          },
        ]}
      >
        {isSyncing
          ? "Syncing..."
          : pendingChanges > 0
          ? `${pendingChanges} pending`
          : formatLastSync()}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
