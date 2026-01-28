import React, { useEffect } from "react";
import { StyleSheet, View, Pressable, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, StatusColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { getElementType, getStatusFlow } from "@/lib/data";
import type { Marker } from "@/lib/data";

interface QuickStatusMenuProps {
  visible: boolean;
  marker: Marker | null;
  position: { x: number; y: number };
  onSelect: (status: string) => void;
  onClose: () => void;
}

const STATUS_CONFIG = {
  planned: { icon: "clock", color: "#A8A8A8", label: "Planned" },
  in_progress: { icon: "play", color: "#FFB142", label: "In Progress" },
  completed: { icon: "check-circle", color: "#26DE81", label: "Completed" },
  issue: { icon: "alert-triangle", color: "#EE5A6F", label: "Issue" },
} as const;

export function QuickStatusMenu({
  visible,
  marker,
  position,
  onSelect,
  onClose,
}: QuickStatusMenuProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 15, stiffness: 200 });
      opacity.value = withTiming(1, { duration: 150 });
    } else {
      scale.value = withTiming(0.8, { duration: 100 });
      opacity.value = withTiming(0, { duration: 100 });
    }
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!marker) return null;

  const elementType = getElementType(marker.elementTypeCode);
  const statusFlow = elementType ? getStatusFlow(elementType.statusFlow) : null;
  const availableStatuses = statusFlow?.steps || ["planned", "in_progress", "completed", "issue"];

  const handleStatusPress = (status: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelect(status);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View
          style={[
            styles.menu,
            {
              backgroundColor: theme.backgroundDefault,
              left: Math.min(position.x - 100, 200),
              top: Math.min(position.y - 80, 400),
            },
            containerStyle,
          ]}
        >
          <View style={styles.header}>
            <ThemedText style={styles.headerText}>{marker.codeHuman}</ThemedText>
            <ThemedText style={[styles.headerSubtext, { color: theme.textSecondary }]}>
              Change Status
            </ThemedText>
          </View>

          <View style={styles.statusGrid}>
            {availableStatuses.map((status) => {
              const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
              if (!config) return null;
              
              const isActive = marker.statusCode === status;
              
              return (
                <Pressable
                  key={status}
                  style={[
                    styles.statusButton,
                    {
                      backgroundColor: isActive
                        ? config.color
                        : config.color + "20",
                    },
                  ]}
                  onPress={() => handleStatusPress(status)}
                >
                  <Feather
                    name={config.icon as any}
                    size={18}
                    color={isActive ? "#fff" : config.color}
                  />
                  <ThemedText
                    style={[
                      styles.statusLabel,
                      { color: isActive ? "#fff" : config.color },
                    ]}
                  >
                    {config.label}
                  </ThemedText>
                  {isActive ? (
                    <Feather name="check" size={14} color="#fff" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.closeButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={onClose}
          >
            <ThemedText style={styles.closeText}>Cancel</ThemedText>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  menu: {
    position: "absolute",
    width: 220,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    marginBottom: 14,
  },
  headerText: {
    fontSize: 16,
    fontWeight: "700",
  },
  headerSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  statusGrid: {
    gap: 8,
  },
  statusButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 10,
  },
  statusLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  closeButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  closeText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
