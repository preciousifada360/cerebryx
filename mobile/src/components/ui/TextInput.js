import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput as RNTextInput,
} from 'react-native';
import theme from '../../config/theme';

/**
 * Premium custom TextInput component conforming to visual tokens.
 * Displays label above input and error warning tags below, handling
 * dynamic border focus outlines.
 */
export default function TextInput({
  label,
  error,
  style,
  ...props
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      <RNTextInput
        style={[
          styles.textInput,
          focused && styles.textInputFocused,
          error && styles.textInputError,
          style,
        ]}
        onFocus={(e) => {
          setFocused(true);
          if (props.onFocus) props.onFocus(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          if (props.onBlur) props.onBlur(e);
        }}
        placeholderTextColor={theme.components.input.placeholderColor}
        {...props}
      />
      
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  label: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    fontWeight: theme.typography.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  textInput: {
    backgroundColor: theme.components.input.background,
    borderWidth: theme.components.input.borderWidth,
    borderColor: theme.components.input.borderColor,
    borderRadius: theme.components.input.borderRadius,
    paddingVertical: theme.components.input.paddingVertical,
    paddingHorizontal: theme.components.input.paddingHorizontal,
    fontSize: theme.components.input.fontSize,
    color: theme.components.input.color,
    minHeight: theme.components.input.minHeight,
  },
  textInputFocused: {
    borderColor: theme.components.input.borderColorFocused,
  },
  textInputError: {
    borderColor: theme.colors.error,
  },
  errorText: {
    fontSize: theme.typography.xs.fontSize,
    lineHeight: theme.typography.xs.lineHeight,
    fontWeight: theme.typography.medium,
    color: theme.colors.error,
    marginTop: theme.spacing.xs,
  },
});
