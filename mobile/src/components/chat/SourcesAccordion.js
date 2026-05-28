import React, { useState } from 'react';
import { StyleSheet, View, Text, Pressable, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme';

/**
 * Collapsible accordion displaying structured source memory snippets.
 * Shows citation counts and allows users to tap snippets to pre-fill search bars.
 */
export default function SourcesAccordion({ sources = [], onSelectSource }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const rotation = useSharedValue(0);

  if (!sources || sources.length === 0) return null;

  const toggleAccordion = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setIsExpanded(!isExpanded);
    rotation.value = withTiming(isExpanded ? 0 : 90, { duration: 200 });
  };

  const arrowStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${rotation.value}deg` }],
    };
  });

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch (_) {
      return 'Unknown date';
    }
  };

  const formatScore = (score) => {
    if (!score) return '0%';
    const pct = Math.round(score * 100);
    return `${pct}%`;
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={toggleAccordion} style={styles.header}>
        <Text style={styles.headerText}>
          Based on {sources.length} {sources.length === 1 ? 'memory' : 'memories'}
        </Text>
        <Animated.Text style={[styles.arrow, arrowStyle]}>▸</Animated.Text>
      </Pressable>

      {isExpanded && (
        <View style={styles.list}>
          {sources.map((source, index) => {
            const truncatedSnippet = source.snippet
              ? source.snippet.length > 80
                ? source.snippet.substring(0, 80) + '...'
                : source.snippet
              : '';

            return (
              <Pressable
                key={source.id || index}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  if (onSelectSource && source.snippet) {
                    onSelectSource(source.snippet);
                  }
                }}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.dateText}>Stored: {formatDate(source.date_stored)}</Text>
                  <Text style={styles.matchText}>
                    {formatScore(source.similarity_score)} match
                  </Text>
                </View>
                <Text style={styles.snippetText}>"{truncatedSnippet}"</Text>
                <Text style={styles.tapToQuery}>Tap to ask about this</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: theme.spacing.xs,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  headerText: {
    fontSize: theme.typography.sm.fontSize,
    fontWeight: theme.typography.medium,
    color: theme.colors.textSecondary,
    marginRight: theme.spacing.xs,
  },
  arrow: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textSecondary,
    lineHeight: Platform.OS === 'ios' ? 14 : 16,
  },
  list: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  cardPressed: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.borderStrong,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  dateText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textTertiary,
    fontWeight: theme.typography.medium,
  },
  matchText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.accent,
    fontWeight: theme.typography.semiBold,
  },
  snippetText: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.textPrimary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  tapToQuery: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.primary,
    fontWeight: theme.typography.medium,
    marginTop: theme.spacing.xs,
    textAlign: 'right',
  },
});
