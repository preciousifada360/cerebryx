import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme'; // visual tokens
import api from '../../config/api';

/**
 * MemoryModal — Premium bottom sheet modal presenting a scrollable view of the full
 * memory content, metadata details (origin, date, frequency), and action shortcuts.
 */
export default function MemoryModal({ visible, memory, onClose, onDelete, navigation }) {
  if (!memory) return null;

  const text = memory.chunk_text || memory.content || '';
  
  const formatDateFull = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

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

  const handleAskAboutThis = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onClose();
    
    // Formulate a natural question based on the memory snippet
    const question = `What did I note about: "${text.substring(0, 80)}..."?`;
    navigation.navigate('Chat', { prefilledText: question });
  };

  const confirmDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    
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
              onClose();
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
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Click outside to close */}
        <Pressable style={styles.dismissArea} onPress={onClose} />
        
        {/* Bottom Sheet Card */}
        <SafeAreaView style={styles.sheetContainer}>
          {/* Drag Handle */}
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          {/* Modal Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Memory Details</Text>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Feather name="x" size={20} color={theme.colors.textSecondary} />
            </Pressable>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.fullText}>{text}</Text>

            {/* Metadata Dividers & Block */}
            <View style={styles.metaContainer}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Source Origin</Text>
                <View style={[styles.sourceBadge, { backgroundColor: colors.bg }]}>
                  <Feather name={getSourceIcon(source)} size={12} color={colors.text} />
                  <Text style={[styles.sourceText, { color: colors.text }]}>{source}</Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Saved On</Text>
                <Text style={styles.metaValue}>{formatDateFull(memory.created_at)}</Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Retrievals</Text>
                <Text style={styles.metaValue}>
                  {retrievalCount === 1 ? 'Retrieved 1 time' : `Retrieved ${retrievalCount} times`}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <Pressable
              onPress={handleAskAboutThis}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Ask about this</Text>
              <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </Pressable>

            <Pressable
              onPress={confirmDelete}
              style={({ pressed }) => [
                styles.dangerButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Feather name="trash-2" size={16} color={theme.colors.error} />
              <Text style={styles.dangerButtonText}>Delete memory</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.lg,
    borderTopRightRadius: theme.borderRadius.lg,
    maxHeight: '80%',
    ...theme.shadows.lg,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.borderStrong,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: theme.typography.lg.fontSize,
    lineHeight: theme.typography.lg.lineHeight,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.textPrimary,
  },
  closeButton: {
    padding: theme.spacing.xs,
  },
  scrollArea: {
    maxHeight: 400,
  },
  scrollContent: {
    padding: theme.spacing.xl,
  },
  fullText: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: 24,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xl,
  },
  metaContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.border,
  },
  metaLabel: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.medium,
  },
  metaValue: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.textPrimary,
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
  footer: {
    padding: theme.spacing.xl,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.components.button.primary.background,
    borderRadius: theme.components.button.primary.borderRadius,
    minHeight: theme.components.button.primary.minHeight,
    paddingVertical: theme.components.button.primary.paddingVertical,
    ...theme.shadows.sm,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
  },
  dangerButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    minHeight: theme.components.button.primary.minHeight,
    paddingVertical: theme.components.button.primary.paddingVertical,
  },
  dangerButtonText: {
    color: theme.colors.error,
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
    marginLeft: 6,
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
