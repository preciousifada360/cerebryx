import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withDelay,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import useTheme from '../../hooks/useTheme';

/**
 * Typing indicator bubble (AI-styled) with 3 staggered pulsing dots.
 */
export default function TypingIndicator() {
  const { theme } = useTheme();

  const d1 = useSharedValue(0.6);
  const d2 = useSharedValue(0.6);
  const d3 = useSharedValue(0.6);

  const pulse = (v, delay) => {
    v.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 450 }),
          withTiming(0.6, { duration: 450 })
        ),
        -1,
        true
      )
    );
  };

  useEffect(() => {
    pulse(d1, 0);
    pulse(d2, 160);
    pulse(d3, 320);
    // Cancel all animations on unmount to avoid background loop leaks
    return () => {
      cancelAnimation(d1);
      cancelAnimation(d2);
      cancelAnimation(d3);
    };
  }, []);

  const s1 = useAnimatedStyle(() => ({ transform: [{ scale: d1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ scale: d2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ scale: d3.value }] }));

  const styles = makeStyles(theme);

  return (
    <View
      style={styles.row}
      accessible={true}
      accessibilityLabel="Cerebryx is thinking"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.avatar} accessible={false} />
      <View style={styles.bubble} accessible={false}>
        <Animated.View style={[styles.dot, s1]} />
        <Animated.View style={[styles.dot, s2]} />
        <Animated.View style={[styles.dot, s3]} />
      </View>
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      marginBottom: 4,
      marginHorizontal: 16,
      alignSelf: 'flex-start',
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: '#6C5CE7',
      marginRight: 8,
    },
    bubble: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 0.5,
      borderColor: theme.colors.border,
      borderRadius: 20,
      borderTopLeftRadius: 4,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#6C5CE7',
      marginHorizontal: 2.5,
    },
  });
