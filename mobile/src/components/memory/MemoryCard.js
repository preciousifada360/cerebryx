import React from 'react';
import { StyleSheet, View, Text, Pressable, Alert, Clipboard } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme'; // visual tokens
import api from '../../config/api';

/**
 * MemoryCard — Premium UI component to render individual memory logs.
 * Shows truncated chunk text, date, source badge with specific color schemes,
 * and retrieval tracking. Supports press, long press action sheet (Copy/Delete).
 */
export default function MemoryCard({ memory, onPress, onDelete }) {
  const text = memory.chunk_text || memory.content || '';
  
  // Format to first 120 characters of chunk_text truncated with "..."
  const truncatedText = text.length > 120 ? `${text.substring(0, 120)}...` : text;
  
  // Format date to "Apr 12" style
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  
  const dateString = formatDate(memory.created_at);
  const source = memory.source_label || 'upload';
  const retrievalCount = memory.retrieval_count || 0;

  const getSourceIcon = (src) => {
    switch (src.toLowerCase()) {
      case 'voice':
        return 'mic';
      case 'chat':
        return 'message-square';
      case 'whatsapp':
        return 'message-circle';
      case 'email':
        return 'mail';
      case 'journal':
        return 'book-open';
      default:
        return 'file-text';
    }
  };

  const getSourceColor = (src) => {
    switch (src.toLowerCase()) {
      case 'voice':
        return { bg: '#E0F2FE', text: '#0369A1' }; // Sky blue
      case 'chat':
        return { bg: '#F3E8FF', text: '#6B21A8' }; // Purple
      case 'whatsapp':
        return { bg: '#DCFCE7', text: '#15803D' }; // Green
      case 'email':
        return { bg: '#FEE2E2', text: '#B91C1C' }; // Red
      case 'journal':
        return { bg: '#FEF3C7', text: '#B45309' }; // Amber
      default:
        return { bg: theme.colors.primaryLight, text: theme.colors.primary };
    }
  };

  const colors = getSourceColor(source);

  const handleLongPress = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    
    Alert.alert(
      'Memory Actions',
      'Choose an action for this memory chunk.',
      [
        {
          text: 'Copy Text',
          onPress: () => {
            Clipboard.setString(text);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          },
        },
        {
          text: 'Delete Memory',
          style: 'destructive',
          onPress: () => confirmDelete(),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete Memory?',
      'This will permanently delete this memory chunk from your brain. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/memories/${memory.id}`);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              if (onDelete) {
                onDelete(memory.id);
              }
            } catch (err) {
              const msg = err.response?.data?.error || err.message || 'Failed to delete memory.';
              Alert.alert('Error', msg);
            }
          },
        },
      ]
    );
  };

  return (
    <Pressable 
      onPress={onPress} 
      onLongPress={handleLongPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed
      ]} 
      delayLongPress={500}
    >
      <Text style={styles.contentText}>
        {truncatedText}
      </Text>
      
      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          {dateString ? <Text style={styles.dateText}>{dateString}</Text> : null}
          <View style={[styles.sourceBadge, { backgroundColor: colors.bg }]}>
            <Feather name={getSourceIcon(source)} size={10} color={colors.text} />
            <Text style={[styles.sourceText, { color: colors.text }]}>{source}</Text>
          </View>
        </View>
        <Text style={styles.retrievalText}>
          {retrievalCount === 1 ? 'Retrieved 1 time' : `Retrieved ${retrievalCount} times`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  cardPressed: {
    opacity: 0.9,
    backgroundColor: theme.colors.border,
  },
  contentText: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textTertiary,
    marginRight: theme.spacing.sm,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: theme.borderRadius.sm,
  },
  sourceText: {
    fontSize: 10,
    fontWeight: theme.typography.medium,
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  retrievalText: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textTertiary,
  },
});
