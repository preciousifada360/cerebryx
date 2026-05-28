import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import theme from '../../config/theme';
import Button from './Button';

/**
 * EmptyState
 *
 * A reusable, premium component to show centered feedback when lists/views are empty.
 * Integrates an emoji/icon, title, subtitle, and an optional CTA Button.
 */
export default function EmptyState({
  icon,
  title,
  subtitle,
  ctaLabel,
  onCta,
}) {
  const showCta = ctaLabel && onCta;

  return (
    <View style={styles.container}>
      {/* Centered Emoji Icon */}
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}

      {/* Styled Title */}
      <Text style={styles.title}>{title}</Text>

      {/* Styled Subtitle */}
      <Text style={styles.subtitle}>{subtitle}</Text>

      {/* Optional CTA Button */}
      {showCta ? (
        <View style={styles.ctaWrapper}>
          <Button
            label={ctaLabel}
            onPress={onCta}
            variant="primary"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxl,
  },
  icon: {
    fontSize: 56,
    textAlign: 'center',
  },
  title: {
    fontSize: theme.typography.lg.fontSize,
    lineHeight: theme.typography.lg.lineHeight,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
  subtitle: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 260,
    marginTop: theme.spacing.sm,
  },
  ctaWrapper: {
    width: '100%',
    maxWidth: 240,
    marginTop: theme.spacing.xl,
  },
});
