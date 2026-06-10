import React, { useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';

/**
 * Collapsible sources accordion.
 * Trigger row with rotating chevron; expanded source cards show snippet,
 * a violet date badge, and a mint similarity bar.
 */
export default function SourcesAccordion({ sources = [], onSelectSource }) {
  const { theme } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const rotation = useSharedValue(0);

  if (!sources || sources.length === 0) return null;

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const next = !isExpanded;
    setIsExpanded(next);
    rotation.value = withSpring(next ? 90 : 0, { stiffness: 300, damping: 20 });
  };

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  };

  const styles = makeStyles(theme);

  return (
    <View style={styles.container}>
      <Pressable onPress={toggle} style={styles.trigger}>
        <Text style={styles.triggerText}>
          Based on {sources.length} {sources.length === 1 ? 'memory' : 'memories'}
        </Text>
        <Animated.View style={chevronStyle}>
          <Feather name="chevron-right" size={16} color={theme.colors.textSecondary} />
        </Animated.View>
      </Pressable>

      {isExpanded && (
        <View>
          {sources.map((source, index) => {
            const snippet = source.snippet || '';
            const score = Math.max(0, Math.min(1, source.similarity_score || 0));
            return (
              <Pressable
                key={source.id || index}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onSelectSource && snippet && onSelectSource(snippet);
                }}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateBadgeText}>{formatDate(source.date_stored)}</Text>
                  </View>
                </View>
                <Text style={styles.snippet} numberOfLines={3}>
                  {snippet}
                </Text>
                <View style={styles.simBarTrack}>
                  <View style={[styles.simBarFill, { width: `${score * 100}%` }]} />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      marginTop: 4,
      width: '100%',
    },
    trigger: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
    },
    triggerText: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.textSecondary,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 10,
      borderWidth: 0.5,
      borderColor: theme.colors.border,
      marginHorizontal: 4,
      marginVertical: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      marginBottom: 6,
    },
    dateBadge: {
      backgroundColor: theme.colors.primaryLight,
      borderRadius: 99,
      paddingVertical: 2,
      paddingHorizontal: 8,
    },
    dateBadgeText: {
      fontSize: 11,
      lineHeight: 16,
      color: '#6C5CE7',
      fontWeight: '600',
    },
    snippet: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.textSecondary,
    },
    simBarTrack: {
      height: 3,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      marginTop: 8,
      overflow: 'hidden',
    },
    simBarFill: {
      height: 3,
      borderRadius: 2,
      backgroundColor: '#A8E6CF',
    },
  });
