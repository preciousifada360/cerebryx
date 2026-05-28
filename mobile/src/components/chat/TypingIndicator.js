import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import theme from '../../config/theme';

/**
 * Animated typing loader bubble mimicking assistant stream boot states.
 * Employs stagger fade sequences using react-native-reanimated.
 */
export default function TypingIndicator() {
  const dot1Opacity = useSharedValue(0.3);
  const dot2Opacity = useSharedValue(0.3);
  const dot3Opacity = useSharedValue(0.3);

  const startPulse = (sharedVal, delay) => {
    sharedVal.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0.3, { duration: 300 })
        ),
        -1, // Infinite repetitions
        true // Reverse direction to make it smooth
      )
    );
  };

  useEffect(() => {
    startPulse(dot1Opacity, 0);
    startPulse(dot2Opacity, 200);
    startPulse(dot3Opacity, 400);
  }, []);

  const dot1Style = useAnimatedStyle(() => ({
    opacity: dot1Opacity.value,
    transform: [{ scale: 0.8 + dot1Opacity.value * 0.2 }],
  }));

  const dot2Style = useAnimatedStyle(() => ({
    opacity: dot2Opacity.value,
    transform: [{ scale: 0.8 + dot2Opacity.value * 0.2 }],
  }));

  const dot3Style = useAnimatedStyle(() => ({
    opacity: dot3Opacity.value,
    transform: [{ scale: 0.8 + dot3Opacity.value * 0.2 }],
  }));

  return (
    <View style={styles.bubble}>
      <View style={styles.container}>
        <Animated.View style={[styles.dot, dot1Style]} />
        <Animated.View style={[styles.dot, dot2Style]} />
        <Animated.View style={[styles.dot, dot3Style]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    backgroundColor: theme.components.chatBubble.assistant.background,
    alignSelf: 'flex-start',
    borderRadius: theme.components.chatBubble.assistant.borderRadius,
    borderTopLeftRadius: theme.components.chatBubble.assistant.borderTopLeftRadius,
    maxWidth: theme.components.chatBubble.assistant.maxWidth,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.components.chatBubble.assistant.marginBottom,
    marginLeft: theme.spacing.md,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 16,
    width: 48,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: theme.colors.textSecondary,
    marginHorizontal: 3,
  },
});
