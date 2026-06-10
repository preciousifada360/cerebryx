import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
} from 'react-native';
import useTheme from '../../hooks/useTheme';

/**
 * Centered ActivityIndicator loading spinner with an optional status message.
 * Conformant to brand color visual design tokens.
 */
export default function LoadingSpinner({ message }) {
  const { theme } = useTheme();
  const s = makeStyles(theme);

  return (
    <View style={s.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      {message && <Text style={s.message}>{message}</Text>}
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      padding: theme.spacing.xl,
    },
    message: {
      marginTop: theme.spacing.md,
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });
