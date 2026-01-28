import React, { useCallback } from "react";
import { StyleSheet, View, Pressable, FlatList } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { SystemBadge } from "@/components/SystemBadge";
import { StatusChip } from "@/components/StatusChip";
import { useTheme } from "@/hooks/useTheme";
import { Colors, SystemColors, StatusColors } from "@/constants/theme";
import { t } from "@/lib/i18n";
import { getElementType } from "@/lib/data";
import type { Marker, SystemCode } from "@/lib/data";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface MarkerListViewProps {
  markers: Marker[];
  selectedMarkerId?: string;
  onMarkerPress: (marker: Marker) => void;
  onMarkerLongPress?: (marker: Marker) => void;
}

interface MarkerItemProps {
  marker: Marker;
  isSelected: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

function MarkerItem({ marker, isSelected, onPress, onLongPress }: MarkerItemProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const elementType = getElementType(marker.elementTypeCode);
  const systemCode = (elementType?.system || "GEN") as SystemCode;
  const systemColor = SystemColors[systemCode];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onLongPress?.();
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.item,
        {
          backgroundColor: isSelected
            ? systemColor + "15"
            : theme.backgroundDefault,
          borderColor: isSelected ? systemColor : "transparent",
        },
        animatedStyle,
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: systemColor + "20" },
        ]}
      >
        <Feather
          name={elementType?.iconName as any || "circle"}
          size={20}
          color={systemColor}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <ThemedText style={styles.code}>{marker.codeHuman}</ThemedText>
          {marker.deviationFlag ? (
            <Feather name="alert-triangle" size={14} color={Colors.light.warning} />
          ) : null}
        </View>
        <ThemedText style={[styles.typeName, { color: theme.textSecondary }]} numberOfLines={1}>
          {elementType ? t(elementType.nameKey) : marker.elementTypeCode}
        </ThemedText>
      </View>

      <StatusChip statusCode={marker.statusCode} size="small" />

      <Feather name="chevron-right" size={18} color={theme.textTertiary} />
    </AnimatedPressable>
  );
}

export function MarkerListView({
  markers,
  selectedMarkerId,
  onMarkerPress,
  onMarkerLongPress,
}: MarkerListViewProps) {
  const { theme } = useTheme();

  const renderItem = useCallback(
    ({ item }: { item: Marker }) => (
      <MarkerItem
        marker={item}
        isSelected={item.id === selectedMarkerId}
        onPress={() => onMarkerPress(item)}
        onLongPress={() => onMarkerLongPress?.(item)}
      />
    ),
    [selectedMarkerId, onMarkerPress, onMarkerLongPress]
  );

  const keyExtractor = useCallback((item: Marker) => item.id, []);

  if (markers.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name="map-pin" size={32} color={theme.textTertiary} />
        </View>
        <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
          {t("plans.noMarkers")}
        </ThemedText>
      </View>
    );
  }

  return (
    <FlatList
      data={markers}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    gap: 12,
    marginBottom: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  code: {
    fontSize: 15,
    fontWeight: "700",
  },
  typeName: {
    fontSize: 13,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 15,
  },
});
