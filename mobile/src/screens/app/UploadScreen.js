import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  SafeAreaView,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme';
import api from '../../config/api';
import VoiceInputButton from '../../components/voice/VoiceInputButton';

const MAX_CHARS = 50000;

/**
 * UploadScreen — Premium text ingestion interface.
 * Allows users to paste raw text (notes, WhatsApp exports, meeting notes, etc.)
 * and save it to their personal Cerebryx memory brain.
 */
export default function UploadScreen() {
  const [text, setText] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isFocused, setIsFocused] = useState(false);

  // Toast animation for success feedback
  const toastProgress = useSharedValue(0);
  const [showToast, setShowToast] = useState(false);

  const animatedToastStyle = useAnimatedStyle(() => ({
    opacity: toastProgress.value,
    transform: [{ translateY: (1 - toastProgress.value) * 20 }],
  }));

  // Send button spring scale
  const sendScale = useSharedValue(1);
  const animatedSendStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const showSuccessToast = useCallback((stored) => {
    setResult(stored);
    setShowToast(true);
    toastProgress.value = withTiming(1, { duration: 250 });

    setTimeout(() => {
      toastProgress.value = withTiming(0, { duration: 250 });
      setTimeout(() => {
        setShowToast(false);
        setResult(null);
      }, 300);
    }, 3000);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!text.trim() || isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Keyboard.dismiss();
    setError(null);
    setIsLoading(true);

    try {
      const payload = {
        text: text.trim(),
      };

      if (sourceLabel.trim()) {
        payload.sourceLabel = sourceLabel.trim();
      }

      const response = await api.post('/upload', payload);
      const data = response.data;

      showSuccessToast(data.stored);
      setText('');
      setSourceLabel('');
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.message ||
        'Failed to save memories. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [text, sourceLabel, isLoading, showSuccessToast]);

  const handlePressIn = () => {
    if (text.trim() && !isLoading) {
      sendScale.value = withSpring(0.95, { damping: 10, stiffness: 300 });
    }
  };

  const handlePressOut = () => {
    sendScale.value = withSpring(1);
  };

  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const isEmpty = !text.trim();

  // Source label pill options
  const sourcePills = ['meeting notes', 'whatsapp', 'email', 'journal', 'voice'];

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.keyboardContainer}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Save to Brain</Text>
          <Text style={styles.headerSubtitle}>
            Paste notes, chats, or anything worth remembering
          </Text>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Source Label Pills */}
          <View style={styles.pillRow}>
            <Text style={styles.pillLabel}>Source type:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll}>
              {sourcePills.map((pill) => (
                <Pressable
                  key={pill}
                  onPress={() => setSourceLabel(sourceLabel === pill ? '' : pill)}
                  style={[
                    styles.pill,
                    sourceLabel === pill && styles.pillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      sourceLabel === pill && styles.pillTextActive,
                    ]}
                  >
                    {pill}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Text Input Area */}
          <View style={styles.inputWrapper}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={isFocused ? "" : "Example: Weekly team sync. Sarah taking lead on design sprint. Launch pushed to Q3. Budget approved for new tools — need to decide which ones by end of month."}
              placeholderTextColor={theme.components.input.placeholderColor}
              style={styles.textInput}
              multiline
              textAlignVertical="top"
              editable={!isLoading}
              scrollEnabled={false}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
            />
          </View>

          {/* Character Counter */}
          <View style={styles.counterRow}>
            <Feather
              name="type"
              size={14}
              color={isOverLimit ? theme.colors.error : theme.colors.textTertiary}
            />
            <Text
              style={[
                styles.counterText,
                isOverLimit && styles.counterTextError,
              ]}
            >
              {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </Text>
          </View>

          {/* Voice Input Button */}
          <VoiceInputButton
            onTranscript={(transcribedText) => {
              if (transcribedText) {
                setText((prevText) => {
                  const prefix = prevText.trim() ? `${prevText}\n\n` : '';
                  return `${prefix}${transcribedText}`;
                });
              }
            }}
          />

          {/* Error Banner */}
          {error && (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={16} color={theme.colors.error} style={styles.errorIcon} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Upload Button */}
        <View style={styles.buttonContainer}>
          <Animated.View style={animatedSendStyle}>
            <Pressable
              onPress={handleUpload}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={isEmpty || isOverLimit || isLoading}
              style={[
                styles.uploadButton,
                (isEmpty || isOverLimit || isLoading) && styles.uploadButtonDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Feather name="upload-cloud" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                  <Text style={styles.uploadButtonText}>Save to brain</Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>

        {/* Floating Success Toast */}
        {showToast && (
          <Animated.View style={[styles.toastContainer, animatedToastStyle]}>
            <View style={styles.toast}>
              <Feather name="check-circle" size={16} color="#FFFFFF" style={styles.toastIcon} />
              <Text style={styles.toastText}>
                Saved! {result} {result === 1 ? 'chunk' : 'chunks'} stored
              </Text>
            </View>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  headerTitle: {
    fontSize: theme.typography.lg.fontSize,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  pillLabel: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.medium,
    marginRight: theme.spacing.sm,
  },
  pillScroll: {
    flexGrow: 0,
  },
  pill: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: theme.spacing.sm,
  },
  pillActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  pillText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.medium,
  },
  pillTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.semiBold,
  },
  inputWrapper: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    minHeight: 240,
    ...theme.shadows.sm,
  },
  textInput: {
    flex: 1,
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textPrimary,
    padding: theme.spacing.lg,
    minHeight: 240,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: theme.spacing.sm,
  },
  counterText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textTertiary,
    marginLeft: theme.spacing.xs,
  },
  counterTextError: {
    color: theme.colors.error,
    fontWeight: theme.typography.semiBold,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.errorLight,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.md,
  },
  errorIcon: {
    marginRight: theme.spacing.sm,
    marginTop: 2,
  },
  errorText: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.error,
    fontWeight: theme.typography.medium,
    flex: 1,
    lineHeight: theme.typography.sm.lineHeight,
  },
  buttonContainer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    minHeight: theme.components.button.primary.minHeight,
    ...theme.shadows.sm,
  },
  uploadButtonDisabled: {
    opacity: 0.4,
  },
  buttonIcon: {
    marginRight: theme.spacing.sm,
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.md.fontSize,
    fontWeight: theme.typography.semiBold,
  },
  toastContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.success,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.md,
  },
  toastIcon: {
    marginRight: theme.spacing.sm,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: theme.typography.sm.fontSize,
    fontWeight: theme.typography.medium,
  },
});
