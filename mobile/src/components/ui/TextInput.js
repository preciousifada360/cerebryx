import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput as RNTextInput,
  Animated,
  Pressable,
} from 'react-native';
import useTheme from '../../hooks/useTheme';

/**
 * Premium TextInput component.
 * Floating label, animated focus border, multiline auto-grow, animated error text.
 */
export default function TextInput({
  label,
  error,
  value,
  onChangeText,
  multiline = false,
  style,
  ...props
}) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  const hasValue = value != null && String(value).length > 0;
  const floated = focused || hasValue;

  const focusAnim = useRef(new Animated.Value(0)).current; // border color
  const labelAnim = useRef(new Animated.Value(floated ? 1 : 0)).current; // floating label
  const errorAnim = useRef(new Animated.Value(error ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(focusAnim, {
      toValue: focused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [focused]);

  useEffect(() => {
    Animated.timing(labelAnim, {
      toValue: floated ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [floated]);

  useEffect(() => {
    Animated.timing(errorAnim, {
      toValue: error ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [error]);

  const borderColor = error
    ? '#FF6B6B'
    : focusAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [theme.colors.border, '#6C5CE7'],
      });

  const borderWidth = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2],
  });

  const styles = makeStyles(theme);

  return (
    <View style={styles.container}>
      {label ? (
        <Animated.Text
          style={[
            styles.label,
            {
              fontSize: labelAnim.interpolate({ inputRange: [0, 1], outputRange: [15, 11] }),
              color: floated ? '#6C5CE7' : theme.colors.textTertiary,
            },
          ]}
        >
          {label}
        </Animated.Text>
      ) : null}

      <Pressable onPress={() => inputRef.current?.focus()}>
        <Animated.View
          style={[
            styles.inputShell,
            { borderColor, borderWidth },
            multiline && styles.inputShellMultiline,
          ]}
        >
          <RNTextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            multiline={multiline}
            style={[styles.input, multiline && styles.inputMultiline, style]}
            onFocus={(e) => {
              setFocused(true);
              props.onFocus && props.onFocus(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              props.onBlur && props.onBlur(e);
            }}
            placeholderTextColor={theme.colors.textTertiary}
            {...props}
          />
        </Animated.View>
      </Pressable>

      {error ? (
        <Animated.Text style={[styles.errorText, { opacity: errorAnim }]}>{error}</Animated.Text>
      ) : null}
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      width: '100%',
      marginBottom: theme.spacing.lg,
    },
    label: {
      fontWeight: '600',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    inputShell: {
      backgroundColor: theme.colors.surface,
      borderRadius: 14,
      height: 52,
      paddingHorizontal: 16,
      justifyContent: 'center',
    },
    inputShellMultiline: {
      height: undefined,
      minHeight: 52,
      paddingVertical: 6,
    },
    input: {
      fontSize: 15,
      color: theme.colors.textPrimary,
      paddingVertical: 14,
    },
    inputMultiline: {
      textAlignVertical: 'top',
      minHeight: 96,
    },
    errorText: {
      fontSize: 12,
      lineHeight: 16,
      color: '#FF6B6B',
      marginTop: 4,
    },
  });
