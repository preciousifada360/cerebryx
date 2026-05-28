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
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme';

/**
 * Premium custom Button component built using theme.js style tokens.
 * Employs scale-down spring micro-animations and light haptics on tap.
 * Handles primary, secondary, and ghost variants in loading and disabled states.
 */
export default function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    if (!disabled && !loading) {
      scale.value = withSpring(0.92, { stiffness: 300, damping: 20 });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { stiffness: 300, damping: 20 });
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          container: styles.secondaryContainer,
          text: styles.secondaryText,
        };
      case 'ghost':
        return {
          container: styles.ghostContainer,
          text: styles.ghostText,
        };
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <Animated.View style={[animatedStyle, styles.animatedWrapper]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.baseContainer,
          variantStyles.container,
          (disabled || loading) && styles.disabledContainer,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' ? '#FFFFFF' : theme.colors.primary}
          />
        ) : (
          <Text style={[styles.baseText, variantStyles.text]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  animatedWrapper: {
    width: '100%',
  },
  baseContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  primaryContainer: {
    backgroundColor: theme.components.button.primary.background,
    borderRadius: theme.components.button.primary.borderRadius,
    paddingVertical: theme.components.button.primary.paddingVertical,
    paddingHorizontal: theme.components.button.primary.paddingHorizontal,
    minHeight: theme.components.button.primary.minHeight,
  },
  primaryText: {
    color: theme.components.button.primary.text,
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
  },
  secondaryContainer: {
    backgroundColor: theme.components.button.secondary.background,
    borderWidth: theme.components.button.secondary.borderWidth,
    borderColor: theme.components.button.secondary.borderColor,
    borderRadius: theme.components.button.secondary.borderRadius,
    paddingVertical: theme.components.button.secondary.paddingVertical,
    paddingHorizontal: theme.components.button.secondary.paddingHorizontal,
    minHeight: theme.components.button.secondary.minHeight,
  },
  secondaryText: {
    color: theme.components.button.secondary.text,
    fontSize: theme.components.button.secondary.fontSize,
    fontWeight: theme.components.button.secondary.fontWeight,
  },
  ghostContainer: {
    backgroundColor: theme.components.button.ghost.background,
    borderRadius: theme.components.button.ghost.borderRadius,
    paddingVertical: theme.components.button.ghost.paddingVertical,
    paddingHorizontal: theme.components.button.ghost.paddingHorizontal,
    minHeight: theme.components.button.ghost.minHeight,
  },
  ghostText: {
    color: theme.components.button.ghost.text,
    fontSize: theme.components.button.ghost.fontSize,
    fontWeight: theme.components.button.ghost.fontWeight,
  },
  disabledContainer: {
    opacity: theme.components.button.disabled.opacity,
  },
  baseText: {
    textAlign: 'center',
  },
});
