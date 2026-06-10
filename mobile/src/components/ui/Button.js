import React from 'react';
import {
  StyleSheet,
  Text,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';

/**
 * Premium Button component.
 * Variants: primary | secondary | ghost | danger.
 * Spring scale + opacity micro-interaction on press, haptics, loading + disabled states.
 */
export default function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const isInactive = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    if (isInactive) return;
    scale.value = withSpring(0.94, { stiffness: 400, damping: 15 });
    opacity.value = withTiming(0.85, { duration: 80 });
    if (variant === 'danger') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { stiffness: 400, damping: 15 });
    opacity.value = withTiming(1, { duration: 80 });
  };

  const styles = makeStyles(theme);

  const variantContainer = {
    primary: styles.primaryContainer,
    secondary: styles.secondaryContainer,
    ghost: styles.ghostContainer,
    danger: styles.dangerContainer,
  }[variant] || styles.primaryContainer;

  const variantText = {
    primary: styles.primaryText,
    secondary: styles.secondaryText,
    ghost: styles.ghostText,
    danger: styles.dangerText,
  }[variant] || styles.primaryText;

  const spinnerColor = variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.colors.primary;

  return (
    <Animated.View style={[styles.wrapper, animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isInactive}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isInactive, busy: loading }}
        style={[
          styles.base,
          variantContainer,
          variant === 'primary' && styles.primaryShadow,
          isInactive && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={spinnerColor} />
        ) : (
          <Text style={[styles.baseText, variantText]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      width: '100%',
    },
    base: {
      width: '100%',
      height: 52,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    baseText: {
      fontSize: 15,
      fontWeight: '600',
      letterSpacing: 0.3,
      textAlign: 'center',
    },
    primaryContainer: {
      backgroundColor: '#6C5CE7',
    },
    primaryText: {
      color: '#FFFFFF',
    },
    primaryShadow: {
      shadowColor: '#6C5CE7',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 12,
      elevation: 8,
    },
    secondaryContainer: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: '#6C5CE7',
    },
    secondaryText: {
      color: '#6C5CE7',
    },
    ghostContainer: {
      backgroundColor: 'transparent',
    },
    ghostText: {
      color: theme.colors.textSecondary,
    },
    dangerContainer: {
      backgroundColor: '#FF6B6B',
    },
    dangerText: {
      color: '#FFFFFF',
    },
    disabled: {
      opacity: 0.38,
    },
  });
