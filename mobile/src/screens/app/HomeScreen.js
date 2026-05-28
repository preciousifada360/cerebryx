import React from 'react';
import { StyleSheet, View, Text, SafeAreaView } from 'react-native';
import theme from '../../config/theme';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Home</Text>
        <Text style={styles.subtitle}>Welcome to Cerebryx</Text>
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
  },
});
