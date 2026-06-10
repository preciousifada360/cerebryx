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
import useTheme from '../../hooks/useTheme';
import api from '../../config/api';

/**
 * MemoryModal — Premium bottom sheet modal presenting a scrollable view of the full
 * memory content, metadata details (origin, date, frequency), and action shortcuts.
 */
export default function MemoryModal({ visible, memory, onClose, onDelete, navigation }) {
  const { theme } = useTheme();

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
      case 'voice': return 'mic';
      case 'chat': return 'message-square';
      case 'whatsapp': return 'message-circle';
      case 'email': return 'mail';
      case 'journal': return 'book-open';
      default: return 'file-text';
    }
  };

  const getSourceColor = (src) => {
    switch (src.toLowerCase()) {
      case 'voice': return { bg: '#E0F2FE', text: '#0369A1' };
      case 'chat': return { bg: '#F3E8FF', text: '#6B21A8' };
      case 'whatsapp': return { bg: '#DCFCE7', text: '#15803D' };
      case 'email': return { bg: '#FEE2E2', text: '#B91C1C' };
      case 'journal': return { bg: '#FEF3C7', text: '#B45309' };
      default: return { bg: theme.colors.primaryLight, text: theme.colors.primary };
    }
  };

  const colors = getSourceColor(source);

  const handleAskAboutThis = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onClose();
    const question = `What did I note about: "${text.substring(0, 80)}..."?`;
    navigation.navigate('Chat', { prefilledText: question });
  };

  const confirmDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    Alert.alert(
      'Delete Memory?',
      'This will permanently delete this memory chunk from your brain. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/memories/${memory.id}`);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              onClose();
              if (onDelete) onDelete(memory.id);
            } catch (err) {
              const msg = err.response?.data?.error || err.message || 'Failed to delete memory.';
              Alert.alert('Error', msg);
            }
          },
        },
      ]
    );
  };

  const s = makeStyles(theme);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <Pressable style={s.dismissArea} onPress={onClose} />
        
        <SafeAreaView style={s.sheetContainer}>
          {/* Drag Handle */}
          <View style={s.handleContainer}>
            <View style={s.handle} />
          </View>

          {/* Modal Header */}
          <View style={s.header}>
            <Text style={s.headerTitle}>Memory Details</Text>
            <Pressable style={s.closeButton} onPress={onClose}>
              <Feather name="x" size={20} color={theme.colors.textSecondary} />
            </Pressable>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={s.scrollArea}
            contentContainerStyle={s.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={s.fullText}>{text}</Text>

            <View style={s.metaContainer}>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>Source Origin</Text>
                <View style={[s.sourceBadge, { backgroundColor: colors.bg }]}>
                  <Feather name={getSourceIcon(source)} size={12} color={colors.text} />
                  <Text style={[s.sourceText, { color: colors.text }]}>{source}</Text>
                </View>
              </View>

              <View style={s.metaRow}>
                <Text style={s.metaLabel}>Saved On</Text>
                <Text style={s.metaValue}>{formatDateFull(memory.created_at)}</Text>
              </View>

              <View style={s.metaRow}>
                <Text style={s.metaLabel}>Retrievals</Text>
                <Text style={s.metaValue}>
                  {retrievalCount === 1 ? 'Retrieved 1 time' : `Retrieved ${retrievalCount} times`}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={s.footer}>
            <Pressable
              onPress={handleAskAboutThis}
              style={({ pressed }) => [s.primaryButton, pressed && s.buttonPressed]}
            >
              <Text style={s.primaryButtonText}>Ask about this</Text>
              <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </Pressable>

            <Pressable
              onPress={confirmDelete}
              style={({ pressed }) => [s.dangerButton, pressed && s.buttonPressed]}
            >
              <Feather name="trash-2" size={16} color={theme.colors.error} />
              <Text style={s.dangerButtonText}>Delete memory</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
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
      fontFamily: theme.typography.fontFamilySemiBold,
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
      fontFamily: theme.typography.fontFamily,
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
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    metaValue: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamily,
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
      fontFamily: theme.typography.fontFamilyMedium,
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
      backgroundColor: theme.colors.primary,
      borderRadius: 14,
      minHeight: 52,
      paddingVertical: theme.spacing.md,
      ...theme.shadows.sm,
    },
    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
    },
    dangerButton: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.colors.error,
      borderRadius: theme.borderRadius.md,
      minHeight: 52,
      paddingVertical: theme.spacing.md,
    },
    dangerButtonText: {
      color: theme.colors.error,
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      marginLeft: 6,
    },
    buttonPressed: {
      opacity: 0.8,
    },
  });
