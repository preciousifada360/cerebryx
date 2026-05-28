import React from 'react';
import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity } from 'react-native';
import useAuth from '../../hooks/useAuth';
import theme from '../../config/theme';

export default function SettingsScreen() {
  const { logout } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Configure app preferences</Text>
        
        <TouchableOpacity style={styles.logoutButton} onPress={logout} activeOpacity={0.8}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  title: {
    fontSize: theme.typography.xxl.fontSize,
    fontWeight: theme.typography.bold,
    color: theme.colors.primary,
  },
  subtitle: {
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xxl,
  },
  logoutButton: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    minWidth: 160,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  logoutText: {
    fontSize: theme.typography.md.fontSize,
    fontWeight: theme.typography.semiBold,
    color: '#FFFFFF',
  },
});
