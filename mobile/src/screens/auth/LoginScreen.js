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

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { theme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message || 'An error occurred during login.');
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
            {/* Header Block */}
            <View style={s.headerBlock}>
              <Text style={s.brandTitle}>Cerebryx</Text>
              <Text style={s.brandSubtitle}>Your personal AI memory companion</Text>
            </View>

            {/* Form Elevated Block */}
            <View style={s.formBlock}>
              <Text style={s.formTitle}>Welcome back</Text>

              {/* Email Input */}
              <View style={s.inputGroup}>
                <Text style={s.inputLabel}>Email Address</Text>
                <TextInput
                  style={[s.textInput, emailFocused && s.textInputFocused]}
                  value={email}
                  onChangeText={(text) => { setEmail(text); if (error) setError(null); }}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  accessibilityLabel="Email address"
                  accessibilityHint="Enter your account email address"
                />
              </View>

              {/* Password Input */}
              <View style={s.inputGroup}>
                <Text style={s.inputLabel}>Password</Text>
                <TextInput
                  style={[s.textInput, passwordFocused && s.textInputFocused]}
                  value={password}
                  onChangeText={(text) => { setPassword(text); if (error) setError(null); }}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  placeholder="Enter your password"
                  placeholderTextColor={theme.colors.textTertiary}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  accessibilityLabel="Password"
                  accessibilityHint="Enter your account password"
                />
              </View>

              {/* Inline Error Message */}
              {error && (
                <View style={s.errorContainer}>
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity
                style={[s.submitButton, loading && s.submitButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
                accessibilityLabel="Log in"
                accessibilityRole="button"
                accessibilityState={{ disabled: loading }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={s.submitButtonText}>Log In</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Footer Navigation Link */}
            <View style={s.footerBlock}>
              <Text style={s.footerText}>Don't have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                disabled={loading}
                accessibilityLabel="Create a new account"
                accessibilityRole="button"
              >
                <Text style={s.footerLink}>Sign Up</Text>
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
      alignItems: 'center',
      marginBottom: theme.spacing.xxl,
    },
    brandTitle: {
      fontSize: theme.typography.hero.fontSize,
      lineHeight: theme.typography.hero.lineHeight,
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.primary,
      letterSpacing: -0.5,
    },
    brandSubtitle: {
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    formBlock: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.xl,
      ...theme.shadows.md,
    },
    formTitle: {
      fontSize: theme.typography.xl.fontSize,
      lineHeight: theme.typography.xl.lineHeight,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textPrimary,
      marginBottom: theme.spacing.lg,
    },
    inputGroup: {
      marginBottom: theme.spacing.lg,
    },
    inputLabel: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.xs,
    },
    textInput: {
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 16,
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textPrimary,
      minHeight: 52,
    },
    textInputFocused: {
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
    submitButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 14,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      minHeight: 52,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: theme.spacing.sm,
    },
    submitButtonDisabled: {
      opacity: 0.38,
    },
    submitButtonText: {
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: '#FFFFFF',
    },
    footerBlock: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: theme.spacing.xl,
    },
    footerText: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
    },
    footerLink: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.primary,
    },
  });
