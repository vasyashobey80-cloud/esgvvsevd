import React, { useCallback } from "react";
import { StyleSheet, View, Dimensions } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

interface ImagePlanViewerProps {
  imageUri: string;
  containerWidth: number;
  containerHeight: number;
  onTap?: (normalizedX: number, normalizedY: number) => void;
  onLongPress?: (normalizedX: number, normalizedY: number, screenX: number, screenY: number) => void;
  children?: React.ReactNode;
}

export function ImagePlanViewer({
  imageUri,
  containerWidth,
  containerHeight,
  onTap,
  onLongPress,
  children,
}: ImagePlanViewerProps) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const resetView = useCallback(() => {
    scale.value = withSpring(1);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    savedScale.value = 1;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  }, []);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.max(0.5, Math.min(5, savedScale.value * event.scale));
    })
    .onEnd(() => {
      if (scale.value < 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
      } else {
        savedScale.value = scale.value;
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
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((event) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (scale.value > 1.5) {
        resetView();
      } else {
        scale.value = withSpring(2.5);
        savedScale.value = 2.5;
        const offsetX = (containerWidth / 2 - event.x) * 1.5;
        const offsetY = (containerHeight / 2 - event.y) * 1.5;
        translateX.value = withSpring(offsetX);
        translateY.value = withSpring(offsetY);
        savedTranslateX.value = offsetX;
        savedTranslateY.value = offsetY;
      }
    });

  const singleTapGesture = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd((event) => {
      if (onTap) {
        const normalizedX = event.x / containerWidth;
        const normalizedY = event.y / containerHeight;
        onTap(normalizedX, normalizedY);
      }
    });

  const longPressGesture = Gesture.LongPress()
    .minDuration(400)
    .onEnd((event) => {
      if (onLongPress) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        const normalizedX = event.x / containerWidth;
        const normalizedY = event.y / containerHeight;
        onLongPress(normalizedX, normalizedY, event.absoluteX, event.absoluteY);
      }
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

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <View style={[styles.planFrame, { width: containerWidth, height: containerHeight }]}>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            contentFit="contain"
            transition={200}
          />
          {children}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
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
  image: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});
