import React, { useEffect } from 'react';
import { StyleSheet, View, TextInput, Pressable, Keyboard } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';
import VoiceInputButton from '../voice/VoiceInputButton';

/**
 * Premium ChatInput bar.
 * Auto-growing multiline field, animated send button (fades in only when text present),
 * spring press, and a voice trigger that preserves recording logic.
 */
export default function ChatInput({ onSend, isStreaming, autoFocus = false, value = '', onChangeText, isOffline = false }) {
  const { theme } = useTheme();
  const sendScale = useSharedValue(1);
  const sendProgress = useSharedValue(value.trim() ? 1 : 0);

  const hasText = !!value.trim();
  const isSendDisabled = !hasText || isStreaming || isOffline;

  useEffect(() => {
    sendProgress.value = withTiming(hasText ? 1 : 0, { duration: 200 });
  }, [hasText]);

  const handleSend = () => {
    if (isSendDisabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onSend(value.trim());
    onChangeText('');
    Keyboard.dismiss();
  };

  const handlePressIn = () => {
    if (!isSendDisabled) sendScale.value = withSpring(0.9, { damping: 12, stiffness: 400 });
  };
  const handlePressOut = () => {
    sendScale.value = withSpring(1, { damping: 12, stiffness: 400 });
  };

  const animatedSendStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
    opacity: sendProgress.value,
  }));

  const styles = makeStyles(theme);

  return (
    <View style={styles.container}>
      <VoiceInputButton
        iconOnly
        onTranscript={(text) => text && onChangeText(text)}
        style={styles.voiceWrap}
      />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Ask your brain..."
        placeholderTextColor={theme.colors.textTertiary}
        style={styles.textInput}
        multiline
        editable={!isStreaming}
        autoFocus={autoFocus}
        accessibilityLabel="Chat message input"
        accessibilityHint="Type a message to ask your brain"
      />

      {hasText ? (
        <Animated.View style={animatedSendStyle}>
          <Pressable
            onPress={handleSend}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={isSendDisabled}
            style={[styles.sendButton, isSendDisabled && styles.sendButtonDisabled]}
            accessibilityLabel="Send message"
            accessibilityRole="button"
            accessibilityState={{ disabled: isSendDisabled }}
          >
            <Feather name="arrow-up" size={18} color={isSendDisabled ? theme.colors.textTertiary : '#FFFFFF'} />
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: theme.colors.surface,
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    voiceWrap: {
      width: 44,
      height: 44,
    },
    textInput: {
      flex: 1,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 22,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 15,
      lineHeight: 20,
      color: theme.colors.textPrimary,
      maxHeight: 120,
    },
    sendButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: '#6C5CE7',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonDisabled: {
      backgroundColor: theme.colors.border,
    },
  });
