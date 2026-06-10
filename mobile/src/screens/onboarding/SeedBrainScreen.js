import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import useAuth from '../../hooks/useAuth';
import useTheme from '../../hooks/useTheme';
import api from '../../config/api';

export default function SeedBrainScreen() {
  const { completeOnboarding } = useAuth();
  const { theme } = useTheme();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [focused, setFocused] = useState(false);

  const handleSave = async () => {
    if (!text.trim()) {
      setError('Please enter a note to save to your brain.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // User is now authenticated — upload will succeed with JWT token
      await api.post('/upload', { text: text.trim() });

      // Mark onboarding complete — RootNavigator will auto-switch to AppNavigator
      await completeOnboarding();
    } catch (err) {
      setError(
        err.response?.data?.error || 
        'Failed to save to your brain. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    setError(null);
    setLoading(true);
    try {
      // Just complete onboarding — RootNavigator will auto-switch to AppNavigator
      await completeOnboarding();
    } catch (err) {
      setError('Failed to skip. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const s = makeStyles(theme);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={s.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={s.keyboardAvoid}
        >
          <View style={s.container}>
            {/* Title / Headline Section */}
            <View style={s.headerBlock}>
              <Text style={s.headline}>Add your first memory</Text>
              <Text style={s.subtitle}>
                Paste anything — meeting notes, ideas, things you want to remember.
              </Text>
            </View>

            {/* Input Form Block */}
            <View style={s.formBlock}>
              <TextInput
                style={[
                  s.textArea,
                  focused && s.textAreaFocused,
                ]}
                value={text}
                onChangeText={(val) => {
                  setText(val);
                  if (error) setError(null);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Example: Weekly sync with the team. Key decisions: launch pushed to Q3, Sarah leading design sprint. Budget approved for new tools."
                placeholderTextColor={theme.colors.textTertiary}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                editable={!loading}
              />

              {/* Inline Error warnings */}
              {error && (
                <View style={s.errorContainer}>
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              {/* Action Buttons */}
              <TouchableOpacity
                style={[
                  s.saveButton,
                  loading && s.saveButtonDisabled,
                ]}
                onPress={handleSave}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={s.saveButtonText}>Save to my brain →</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={s.skipButton}
                onPress={handleSkip}
                disabled={loading}
                activeOpacity={0.7}
              >
                <Text style={s.skipButtonText}>Skip for now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    keyboardAvoid: {
      flex: 1,
    },
    container: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    headerBlock: {
      marginBottom: theme.spacing.xxl,
    },
    headline: {
      fontSize: theme.typography.xxl.fontSize,
      lineHeight: theme.typography.xxl.lineHeight,
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.primary,
      marginBottom: theme.spacing.sm,
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
    },
    formBlock: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.xl,
      ...theme.shadows.md,
    },
    textArea: {
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textPrimary,
      minHeight: 160,
      marginBottom: theme.spacing.lg,
    },
    textAreaFocused: {
      borderColor: theme.colors.primary,
    },
    errorContainer: {
      backgroundColor: theme.colors.errorLight,
      padding: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      marginBottom: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.error,
    },
    errorText: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.error,
    },
    saveButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 14,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      minHeight: 52,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: theme.spacing.md,
    },
    saveButtonDisabled: {
      opacity: 0.38,
    },
    saveButtonText: {
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: '#FFFFFF',
    },
    skipButton: {
      paddingVertical: theme.spacing.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    skipButtonText: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textSecondary,
      textDecorationLine: 'underline',
    },
  });
