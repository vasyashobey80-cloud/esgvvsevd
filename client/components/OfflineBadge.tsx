import React, { useState, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withSequence,
  withTiming,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "./ThemedText";
import { BorderRadius, Spacing } from "@/constants/theme";
import { syncService } from "@/lib/sync-service";

interface OfflineBadgeProps {
  style?: any;
}

export function OfflineBadge({ style }: OfflineBadgeProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const checkStatus = () => {
      const online = syncService.getOnlineStatus();
      const pending = syncService.getPendingEventsCount();
      setIsOnline(online);
      setPendingCount(pending);
      
      if (!online || pending > 0) {
        opacity.value = withSpring(1);
      } else {
        opacity.value = withSpring(0);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: opacity.value }],
  }));

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, animatedStyle, style]}>
      <Feather 
        name={isOnline ? "upload-cloud" : "wifi-off"} 
        size={14} 
        color="#fff" 
      />
      <ThemedText style={styles.text}>
        {isOnline ? `${pendingCount} pending` : "Offline"}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f59e0b",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  text: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
});
