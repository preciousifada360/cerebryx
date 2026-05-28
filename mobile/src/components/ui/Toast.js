import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import useTheme from '../../hooks/useTheme';

/**
 * Toast Component
 * 
 * Premium slide-in banner at the top of the screen below the status bar.
 * Supports 'success', 'error', and 'info' states.
 */
export default function Toast({ message, type = 'info', visible, onHide }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-150);

  useEffect(() => {
    if (visible && message) {
      // Slide in from top
      translateY.value = withSpring(0, { damping: 15, stiffness: 120 });

      // Auto-hide after 3 seconds
      const timer = setTimeout(() => {
        hideToast();
      }, 3000);

      return () => clearTimeout(timer);
    } else {
      // Slide out
      translateY.value = withTiming(-150, { duration: 250 });
    }
  }, [visible, message]);

  const hideToast = () => {
    translateY.value = withTiming(-150, { duration: 250 }, (finished) => {
      if (finished && onHide) {
        runOnJS(onHide)();
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  // Decide colors and icon based on type
  let iconName = 'info';
  let backgroundColor = theme.colors.infoLight;
  let textColor = theme.colors.info;
  let borderColor = theme.colors.info;

  if (type === 'success') {
    iconName = 'check-circle';
    backgroundColor = theme.colors.successLight;
    textColor = theme.colors.success;
    borderColor = theme.colors.success;
  } else if (type === 'error') {
    iconName = 'alert-circle';
    backgroundColor = theme.colors.errorLight;
    textColor = theme.colors.error;
    borderColor = theme.colors.error;
  }

  // Calculate dynamic top positioning to sit below status bar
  const topPosition = Math.max(insets.top, 20) + 10;

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        {
          top: topPosition,
          backgroundColor,
          borderColor,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          marginHorizontal: theme.spacing.lg,
          borderRadius: theme.borderRadius.md,
          ...theme.shadows.md,
        },
        animatedStyle,
      ]}
    >
      <Feather name={iconName} size={18} color={textColor} style={styles.icon} />
      <Text style={[styles.text, { color: textColor, fontSize: theme.typography.sm.fontSize }]}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  icon: {
    marginRight: 10,
  },
  text: {
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
});
