import React from 'react';
import { StyleSheet, View, Text, StatusBar } from 'react-native';

/**
 * Cerebryx — Root Component
 * This is a placeholder for Day 1. Navigation, auth context,
 * and theme provider will be added on Days 3–4.
 */
export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B2B4B" />
      <View style={styles.content}>
        <Text style={styles.logo}>🧠</Text>
        <Text style={styles.title}>Cerebryx</Text>
        <Text style={styles.subtitle}>Your AI-powered second brain</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>Day 1 — Scaffold Complete ✓</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1B2B4B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#EEEEF5',
    letterSpacing: 1,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: '#9090A8',
    marginBottom: 32,
  },
  statusBadge: {
    backgroundColor: 'rgba(45, 58, 140, 0.6)',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(91, 111, 212, 0.3)',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#5B6FD4',
  },
});
