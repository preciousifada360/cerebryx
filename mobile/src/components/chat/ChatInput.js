import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Pressable,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme';
import VoiceInputButton from '../voice/VoiceInputButton';

/**
 * Premium ChatInput bar incorporating responsive send buttons, spring scale effects,
 * light tactile haptics, and left-aligned placeholder voice triggers.
 */
export default function ChatInput({ onSend, isStreaming, autoFocus = false, value = '', onChangeText, isOffline = false }) {
  const sendScale = useSharedValue(1);
  const sendOpacity = useSharedValue(0.4);

  const isSendDisabled = !value.trim() || isStreaming || isOffline;

  useEffect(() => {
    sendOpacity.value = withTiming(isSendDisabled ? 0.4 : 1, { duration: 150 });
  }, [isSendDisabled]);

  const handleSend = () => {
    if (isSendDisabled) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onSend(value.trim());
    onChangeText('');
    Keyboard.dismiss();
  };

  const handlePressIn = () => {
    if (!isSendDisabled) {
      sendScale.value = withSpring(0.9, { damping: 10, stiffness: 300 });
    }
  };

  const handlePressOut = () => {
    sendScale.value = withSpring(1);
  };

  const animatedSendStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: sendScale.value }],
      opacity: sendOpacity.value,
    };
  });

  return (
    <View style={styles.outerContainer}>
      <View style={styles.inputContainer}>
        {/* Left Voice Trigger */}
        <VoiceInputButton
          iconOnly
          onTranscript={(text) => {
            if (text) {
              onChangeText(text);
            }
          }}
          style={{ marginRight: 4 }}
        />

        {/* Central Text Area */}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Ask Cerebryx anything..."
          placeholderTextColor={theme.components.input.placeholderColor}
          style={styles.textInput}
          multiline={false}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          editable={!isStreaming}
          autoFocus={autoFocus}
        />

        <Animated.View style={animatedSendStyle}>
          <Pressable
            onPress={handleSend}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={isSendDisabled}
            style={[
              styles.sendButton,
              isSendDisabled && styles.sendButtonDisabled,
            ]}
          >
            <Feather
              name="arrow-up"
              size={18}
              color={isSendDisabled ? theme.colors.textTertiary : '#FFFFFF'}
            />
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    paddingLeft: theme.spacing.sm,
    paddingRight: theme.spacing.xs,
    height: 52,
    ...theme.shadows.sm,
  },
  textInput: {
    flex: 1,
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textPrimary,
    paddingHorizontal: theme.spacing.sm,
    height: '100%',
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonPressed: {
    backgroundColor: theme.colors.surfaceElevated,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  sendButtonDisabled: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
