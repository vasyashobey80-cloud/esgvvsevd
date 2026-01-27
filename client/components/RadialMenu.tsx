import React, { useCallback } from "react";
import { StyleSheet, View, Pressable, Dimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { ThemedText } from "./ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, BorderRadius } from "@/constants/theme";
import { SYSTEMS } from "@/lib/data";
import type { SystemCode } from "@/lib/data";

const SYSTEM_COLORS: Record<SystemCode, string> = {
  POWER: Colors.light.systemPower,
  LAN: Colors.light.systemLan,
  WIFI: Colors.light.systemWifi,
  CCTV: Colors.light.systemCctv,
  ALARM: Colors.light.systemAlarm,
  IPVD: Colors.light.systemIpvd,
  AV: Colors.light.systemAv,
  GEN: Colors.light.systemGen,
};

const SYSTEM_ICONS: Record<SystemCode, string> = {
  POWER: "zap",
  LAN: "wifi",
  WIFI: "radio",
  CCTV: "video",
  ALARM: "bell",
  IPVD: "phone",
  AV: "tv",
  GEN: "file-text",
};

interface RadialMenuProps {
  visible: boolean;
  centerX: number;
  centerY: number;
  onSelect: (system: SystemCode) => void;
  onClose: () => void;
}

const MENU_RADIUS = 90;
const ITEM_SIZE = 48;

export function RadialMenu({
  visible,
  centerX,
  centerY,
  onSelect,
  onClose,
}: RadialMenuProps) {
  const { theme } = useTheme();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  React.useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200 });
      scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    } else {
      opacity.value = withTiming(0, { duration: 150 });
      scale.value = withTiming(0.5, { duration: 150 });
    }
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const handleItemPress = useCallback(
    (system: SystemCode) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onSelect(system);
    },
    [onSelect]
  );

  const handleBackdropPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  }, [onClose]);

  if (!visible) return null;

  const systems = SYSTEMS.slice(0, 8);
  const angleStep = (2 * Math.PI) / systems.length;
  const startAngle = -Math.PI / 2;

  const { width, height } = Dimensions.get("window");
  const adjustedX = Math.max(MENU_RADIUS + 20, Math.min(centerX, width - MENU_RADIUS - 20));
  const adjustedY = Math.max(MENU_RADIUS + 60, Math.min(centerY, height - MENU_RADIUS - 100));

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={styles.backdrop} onPress={handleBackdropPress} />
      <Animated.View
        style={[
          styles.menuContainer,
          containerStyle,
          {
            left: adjustedX - MENU_RADIUS - ITEM_SIZE / 2,
            top: adjustedY - MENU_RADIUS - ITEM_SIZE / 2,
          },
        ]}
      >
        <View
          style={[
            styles.centerCircle,
            { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
          ]}
        >
          <Feather name="plus" size={20} color={theme.textSecondary} />
        </View>
        {systems.map((system, index) => {
          const angle = startAngle + index * angleStep;
          const x = Math.cos(angle) * MENU_RADIUS;
          const y = Math.sin(angle) * MENU_RADIUS;
          const color = SYSTEM_COLORS[system.code];
          const icon = SYSTEM_ICONS[system.code];

          return (
            <Pressable
              key={system.code}
              style={[
                styles.menuItem,
                {
                  backgroundColor: color,
                  left: MENU_RADIUS + ITEM_SIZE / 2 + x - ITEM_SIZE / 2,
                  top: MENU_RADIUS + ITEM_SIZE / 2 + y - ITEM_SIZE / 2,
                },
              ]}
              onPress={() => handleItemPress(system.code)}
            >
              <Feather name={icon as any} size={22} color="white" />
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  menuContainer: {
    position: "absolute",
    width: MENU_RADIUS * 2 + ITEM_SIZE,
    height: MENU_RADIUS * 2 + ITEM_SIZE,
  },
  centerCircle: {
    position: "absolute",
    left: MENU_RADIUS + ITEM_SIZE / 2 - 24,
    top: MENU_RADIUS + ITEM_SIZE / 2 - 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  menuItem: {
    position: "absolute",
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: ITEM_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
});
