import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useVoice from '../../hooks/useVoice';
import useTheme from '../../hooks/useTheme';

/**
 * VoiceInputButton
 *
 * A premium, highly animated microphone button that triggers speech-to-text.
 * Supports:
 * - Press and hold gesture (onPressIn/onPressOut) to record.
 * - Haptic feedback for transitions.
 * - Dynamic light/dark theme support using theme tokens.
 * - Two modes: `iconOnly` (for ChatInput) or standard button/card (for UploadScreen).
 *
 * Props:
 * @param {function} onTranscript - Callback when transcription succeeds: (text) => void
 * @param {boolean} iconOnly - Renders as a small inline circle button if true
 * @param {object} style - Custom styling overrides
 */
export default function VoiceInputButton({ onTranscript, iconOnly = false, style }) {
  const { theme } = useTheme();
  const {
    isRecording,
    isTranscribing,
    transcript,
    startRecording,
    stopRecording,
    error,
  } = useVoice();

  // Animation values for pulsing red ring
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  // Trigger pulse animation when recording starts
  useEffect(() => {
    if (isRecording) {
      pulseScale.value = withRepeat(
        withTiming(1.6, { duration: 1000 }),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withTiming(0, { duration: 1000 }),
        -1,
        false
      );
    } else {
      pulseScale.value = 1;
      pulseOpacity.value = 0;
    }
  }, [isRecording]);

  // Pass transcript back to parent when completed successfully
  useEffect(() => {
    if (transcript && onTranscript) {
      onTranscript(transcript);
    }
  }, [transcript]);

  // Haptic feedback trigger
  const triggerHaptic = (type) => {
    if (Platform.OS !== 'web') {
      if (type === 'start') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else if (type === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (type === 'error') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
    }
  };

  const handlePressIn = async () => {
    triggerHaptic('start');
    await startRecording();
  };

  const handlePressOut = async () => {
    const text = await stopRecording();
    if (text) {
      triggerHaptic('success');
    } else {
      triggerHaptic('error');
    }
  };

  // Reanimated style for the pulse ring
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const s = makeStyles(theme);

  // Render inline circle mode (e.g. inside ChatInput.js)
  if (iconOnly) {
    return (
      <View style={[s.inlineContainer, style]}>
        {isRecording && (
          <Animated.View style={[s.inlinePulse, pulseStyle]} />
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={isTranscribing}
          style={[
            s.inlineButton,
            isRecording && s.inlineButtonActive,
            isTranscribing && s.inlineButtonTranscribing,
            error && s.inlineButtonError,
          ]}
        >
          {isTranscribing ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Feather
              name="mic"
              size={18}
              color={
                isRecording
                  ? '#FFFFFF'
                  : error
                  ? theme.colors.error
                  : theme.colors.textSecondary
              }
            />
          )}
        </TouchableOpacity>
      </View>
    );
  }

  // Render full button mode (e.g. inside UploadScreen.js)
  return (
    <View style={[s.blockContainer, style]}>
      <View style={s.micWrapper}>
        {isRecording && (
          <Animated.View style={[s.blockPulse, pulseStyle]} />
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={isTranscribing}
          style={[
            s.blockButton,
            isRecording && s.blockButtonActive,
            isTranscribing && s.blockButtonTranscribing,
            error && s.blockButtonError,
          ]}
        >
          {isTranscribing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather
              name={isRecording ? 'square' : 'mic'}
              size={22}
              color="#FFFFFF"
            />
          )}
        </TouchableOpacity>
      </View>

      {/* Label and Status */}
      <View style={s.statusWrapper}>
        {isRecording && (
          <Text style={s.statusTextRecording}>Recording memory...</Text>
        )}
        {isTranscribing && (
          <Text style={s.statusTextTranscribing}>Transcribing audio...</Text>
        )}
        {error && (
          <Text style={s.statusTextError}>{error}</Text>
        )}
        {!isRecording && !isTranscribing && !error && (
          <Text style={s.statusTextIdle}>Hold to dictate note</Text>
        )}
      </View>
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    // ─── Inline Circle Styles (ChatInput) ───
    inlineContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 38,
      height: 38,
    },
    inlineButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    inlineButtonActive: {
      backgroundColor: theme.colors.error,
      borderColor: theme.colors.error,
    },
    inlineButtonTranscribing: {
      backgroundColor: theme.colors.surfaceElevated,
      borderColor: theme.colors.border,
    },
    inlineButtonError: {
      borderColor: theme.colors.error,
      backgroundColor: theme.colors.errorLight,
    },
    inlinePulse: {
      position: 'absolute',
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.colors.error,
      zIndex: -1,
    },

    // ─── Block Styles (UploadScreen) ───
    blockContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      marginVertical: theme.spacing.sm,
      ...theme.shadows.sm,
    },
    micWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 48,
      height: 48,
      marginRight: theme.spacing.md,
    },
    blockButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    blockButtonActive: {
      backgroundColor: theme.colors.error,
    },
    blockButtonTranscribing: {
      backgroundColor: theme.colors.textTertiary,
    },
    blockButtonError: {
      backgroundColor: theme.colors.error,
    },
    blockPulse: {
      position: 'absolute',
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.colors.error,
      zIndex: -1,
    },
    statusWrapper: {
      flex: 1,
      justifyContent: 'center',
    },
    statusTextIdle: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    statusTextRecording: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.error,
    },
    statusTextTranscribing: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.primary,
    },
    statusTextError: {
      fontSize: theme.typography.xs.fontSize,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.error,
    },
  });
