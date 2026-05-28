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
import api from '../../config/api';
import theme from '../../config/theme'; // calm, premium visual tokens

export default function SeedBrainScreen() {
  const { completeOnboarding } = useAuth();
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
      // Call backend to upload the seed memory
      await api.post('/upload', { text: text.trim() });

      // Save onboarding complete flag to secure store and local context state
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
      // Just complete onboarding flag without saving text
      await completeOnboarding();
    } catch (err) {
      setError('Failed to skip. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoid}
        >
          <View style={styles.container}>
            {/* Title / Headline Section */}
            <View style={styles.headerBlock}>
              <Text style={styles.headline}>Add your first memory</Text>
              <Text style={styles.subtitle}>
                Paste anything — meeting notes, ideas, things you want to remember.
              </Text>
            </View>

            {/* Input Form Block */}
            <View style={styles.formBlock}>
              <TextInput
                style={[
                  styles.textArea,
                  focused && styles.textAreaFocused,
                ]}
                value={text}
                onChangeText={(val) => {
                  setText(val);
                  if (error) setError(null);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Example: Weekly sync with the team. Key decisions: launch pushed to Q3, Sarah leading design sprint. Budget approved for new tools."
                placeholderTextColor={theme.components.input.placeholderColor}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                editable={!loading}
              />

              {/* Inline Error warnings */}
              {error && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Action Buttons */}
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  loading && styles.saveButtonDisabled,
                ]}
                onPress={handleSave}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save to my brain →</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.skipButton}
                onPress={handleSkip}
                disabled={loading}
                activeOpacity={0.7}
              >
                <Text style={styles.skipButtonText}>Skip for now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: theme.typography.bold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textSecondary,
  },
  formBlock: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    ...theme.shadows.md,
  },
  textArea: {
    backgroundColor: theme.components.input.background,
    borderWidth: theme.components.input.borderWidth,
    borderColor: theme.components.input.borderColor,
    borderRadius: theme.components.input.borderRadius,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textPrimary,
    minHeight: 160,
    marginBottom: theme.spacing.lg,
  },
  textAreaFocused: {
    borderColor: theme.components.input.borderColorFocused,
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
    fontWeight: theme.typography.medium,
    color: theme.colors.error,
  },
  saveButton: {
    backgroundColor: theme.components.button.primary.background,
    borderRadius: theme.components.button.primary.borderRadius,
    paddingVertical: theme.components.button.primary.paddingVertical,
    paddingHorizontal: theme.components.button.primary.paddingHorizontal,
    minHeight: theme.components.button.primary.minHeight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  saveButtonDisabled: {
    opacity: theme.components.button.disabled.opacity,
  },
  saveButtonText: {
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
    color: theme.components.button.primary.text,
  },
  skipButton: {
    paddingVertical: theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
