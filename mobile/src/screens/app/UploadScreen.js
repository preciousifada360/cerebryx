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
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';
import api from '../../config/api';
import VoiceInputButton from '../../components/voice/VoiceInputButton';
import Toast from '../../components/ui/Toast';

const MAX_CHARS = 50000;

/**
 * UploadScreen — Premium text ingestion interface.
 * Allows users to paste raw text (notes, WhatsApp exports, meeting notes, etc.)
 * and save it to their personal Cerebryx memory brain.
 */
export default function UploadScreen() {
  const { theme } = useTheme();
  const [text, setText] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFocused, setIsFocused] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  // Send button spring scale
  const sendScale = useSharedValue(1);
  const animatedSendStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const showSuccessToast = useCallback((stored) => {
    setToast({
      visible: true,
      message: `Saved! ${stored} ${stored === 1 ? 'chunk' : 'chunks'} stored`,
      type: 'success',
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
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

  const sourcePills = ['meeting notes', 'whatsapp', 'email', 'journal', 'voice'];

  const s = makeStyles(theme);

  return (
    <SafeAreaView style={s.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={s.keyboardContainer}
      >
        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Save to Brain</Text>
          <Text style={s.headerSubtitle}>
            Paste notes, chats, or anything worth remembering
          </Text>
        </View>

        <ScrollView
          style={s.scrollArea}
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Source Label Pills */}
          <View style={s.pillRow}>
            <Text style={s.pillLabel}>Source type:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pillScroll}>
              {sourcePills.map((pill) => (
                <Pressable
                  key={pill}
                  onPress={() => setSourceLabel(sourceLabel === pill ? '' : pill)}
                  style={[
                    s.pill,
                    sourceLabel === pill && s.pillActive,
                  ]}
                >
                  <Text
                    style={[
                      s.pillText,
                      sourceLabel === pill && s.pillTextActive,
                    ]}
                  >
                    {pill}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Text Input Area */}
          <View style={[s.inputWrapper, isFocused && s.inputWrapperFocused]}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={isFocused ? "" : "Example: Weekly team sync. Sarah taking lead on design sprint. Launch pushed to Q3. Budget approved for new tools — need to decide which ones by end of month."}
              placeholderTextColor={theme.colors.textTertiary}
              style={s.textInput}
              multiline
              textAlignVertical="top"
              editable={!isLoading}
              scrollEnabled={false}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
            />
          </View>

          {/* Character Counter */}
          <View style={s.counterRow}>
            <Feather
              name="type"
              size={14}
              color={isOverLimit ? theme.colors.error : theme.colors.textTertiary}
            />
            <Text
              style={[
                s.counterText,
                isOverLimit && s.counterTextError,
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
            <View style={s.errorBanner}>
              <Feather name="alert-circle" size={16} color={theme.colors.error} style={s.errorIcon} />
              <Text style={s.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Upload Button */}
        <View style={s.buttonContainer}>
          <Animated.View style={animatedSendStyle}>
            <Pressable
              onPress={handleUpload}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={isEmpty || isOverLimit || isLoading}
              style={[
                s.uploadButton,
                (isEmpty || isOverLimit || isLoading) && s.uploadButtonDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Feather name="upload-cloud" size={20} color="#FFFFFF" style={s.buttonIcon} />
                  <Text style={s.uploadButtonText}>Save to brain</Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>

        {/* Toast Notification */}
        <Toast
          message={toast.message}
          type={toast.type}
          visible={toast.visible}
          onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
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
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.textPrimary,
    },
    headerSubtitle: {
      fontSize: theme.typography.xs.fontSize,
      fontFamily: theme.typography.fontFamily,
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
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
      marginRight: theme.spacing.sm,
    },
    pillScroll: {
      flexGrow: 0,
    },
    pill: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      borderRadius: 9999,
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
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    pillTextActive: {
      color: theme.colors.primary,
      fontFamily: theme.typography.fontFamilySemiBold,
    },
    inputWrapper: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      minHeight: 240,
      ...theme.shadows.sm,
    },
    inputWrapperFocused: {
      borderColor: theme.colors.primary,
    },
    textInput: {
      flex: 1,
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamily,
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
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textTertiary,
      marginLeft: theme.spacing.xs,
    },
    counterTextError: {
      color: theme.colors.error,
      fontFamily: theme.typography.fontFamilySemiBold,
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
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.error,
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
      minHeight: 52,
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
      fontFamily: theme.typography.fontFamilySemiBold,
    },
  });
