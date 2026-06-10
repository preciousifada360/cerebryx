import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated } from 'react-native';
import useTheme from '../../hooks/useTheme';
import Button from './Button';

/**
 * EmptyState
 *
 * Centered feedback for empty lists/views. Icon-in-circle, title, subtitle, optional CTA.
 * Staggered entrance animation plays once on mount.
 */
export default function EmptyState({ icon, title, subtitle, ctaLabel, onCta }) {
  const { theme } = useTheme();
  const showCta = ctaLabel && onCta;

  const iconScale = useRef(new Animated.Value(0.7)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const subtitleAnim = useRef(new Animated.Value(0)).current;
  const ctaAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(iconScale, {
      toValue: 1,
      stiffness: 200,
      damping: 18,
      mass: 1,
      useNativeDriver: true,
    }).start();
    Animated.timing(titleAnim, { toValue: 1, duration: 300, delay: 150, useNativeDriver: true }).start();
    Animated.timing(subtitleAnim, { toValue: 1, duration: 300, delay: 250, useNativeDriver: true }).start();
    Animated.timing(ctaAnim, { toValue: 1, duration: 300, delay: 350, useNativeDriver: true }).start();
  }, []);

  const styles = makeStyles(theme);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.iconCircle, { transform: [{ scale: iconScale }] }]}>
        <Text style={styles.icon}>{icon}</Text>
      </Animated.View>

      <Animated.Text
        style={[
          styles.title,
          { opacity: titleAnim, transform: [{ translateY: titleAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] },
        ]}
      >
        {title}
      </Animated.Text>

      <Animated.Text
        style={[
          styles.subtitle,
          { opacity: subtitleAnim, transform: [{ translateY: subtitleAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
        ]}
      >
        {subtitle}
      </Animated.Text>

      {showCta ? (
        <Animated.View style={[styles.ctaWrapper, { opacity: ctaAnim }]}>
          <Button label={ctaLabel} onPress={onCta} variant="primary" />
        </Animated.View>
      ) : null}
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    },
    iconCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    icon: {
      fontSize: 32,
      textAlign: 'center',
    },
    title: {
      fontSize: 20,
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.textPrimary,
      marginTop: 24,
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 15,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      marginTop: 8,
      textAlign: 'center',
      maxWidth: 260,
      lineHeight: 22,
    },
    ctaWrapper: {
      width: '100%',
      maxWidth: 260,
      marginTop: 32,
    },
  });
