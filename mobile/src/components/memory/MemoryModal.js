import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  SafeAreaView,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';
import api from '../../config/api';

/**
 * MemoryModal — Premium bottom sheet modal presenting a scrollable view of the full
 * memory content, metadata details, related memories panel, and inline edit capability.
 */
export default function MemoryModal({ visible, memory, onClose, onDelete, onUpdate, navigation }) {
  const { theme } = useTheme();

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Related memories state
  const [related, setRelated] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  // Reset edit and related when memory changes
  useEffect(() => {
    if (memory) {
      setEditText(memory.chunk_text || memory.content || '');
      setIsEditing(false);
      setRelated([]);
      // Fetch related memories after a short delay to not block modal open
      const timer = setTimeout(() => fetchRelated(memory.id), 400);
      return () => clearTimeout(timer);
    }
  }, [memory?.id]);

  const fetchRelated = async (id) => {
    if (!id) return;
    setLoadingRelated(true);
    try {
      const res = await api.get(`/memories/${id}/related`);
      setRelated(res.data?.related || []);
    } catch {
      // related is best-effort
      setRelated([]);
    } finally {
      setLoadingRelated(false);
    }
  };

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

  const formatDateShort = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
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

  const handleSaveEdit = async () => {
    if (!editText.trim() || editText.trim() === text) {
      setIsEditing(false);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsSavingEdit(true);
    try {
      await api.patch(`/memories/${memory.id}`, { text: editText.trim() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (onUpdate) onUpdate(memory.id, editText.trim());
      setIsEditing(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save changes.');
    } finally {
      setIsSavingEdit(false);
    }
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
            <View style={s.headerActions}>
              {!isEditing && (
                <Pressable
                  style={s.editHeaderButton}
                  onPress={() => {
                    setEditText(text);
                    setIsEditing(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }}
                >
                  <Feather name="edit-2" size={16} color={theme.colors.primary} />
                </Pressable>
              )}
              <Pressable style={s.closeButton} onPress={onClose}>
                <Feather name="x" size={20} color={theme.colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={s.scrollArea}
            contentContainerStyle={s.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Memory text — view or edit mode */}
            {isEditing ? (
              <View style={s.editContainer}>
                <TextInput
                  value={editText}
                  onChangeText={setEditText}
                  style={s.editInput}
                  multiline
                  textAlignVertical="top"
                  autoFocus
                  editable={!isSavingEdit}
                  placeholder="Edit your memory..."
                  placeholderTextColor={theme.colors.textTertiary}
                />
                <View style={s.editActions}>
                  <Pressable
                    style={s.editCancelButton}
                    onPress={() => { setIsEditing(false); setEditText(text); }}
                  >
                    <Text style={s.editCancelText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={[s.editSaveButton, isSavingEdit && { opacity: 0.6 }]}
                    onPress={handleSaveEdit}
                    disabled={isSavingEdit}
                  >
                    {isSavingEdit
                      ? <ActivityIndicator size="small" color="#fff" />
                      : <Text style={s.editSaveText}>Save changes</Text>
                    }
                  </Pressable>
                </View>
              </View>
            ) : (
              <Text style={s.fullText}>{text}</Text>
            )}

            {/* Metadata */}
            {!isEditing && (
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

                <View style={[s.metaRow, { borderBottomWidth: 0 }]}>
                  <Text style={s.metaLabel}>Retrievals</Text>
                  <Text style={s.metaValue}>
                    {retrievalCount === 1 ? 'Retrieved 1 time' : `Retrieved ${retrievalCount} times`}
                  </Text>
                </View>
              </View>
            )}

            {/* Related Memories Panel */}
            {!isEditing && (
              <View style={s.relatedSection}>
                <Text style={s.relatedTitle}>
                  <Feather name="link-2" size={12} color={theme.colors.textSecondary} />
                  {'  '}Related memories
                </Text>

                {loadingRelated ? (
                  <View style={s.relatedLoading}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  </View>
                ) : related.length > 0 ? (
                  <View style={s.relatedList}>
                    {related.map((item) => (
                      <Pressable
                        key={item.id}
                        style={({ pressed }) => [s.relatedCard, pressed && { opacity: 0.7 }]}
                        onPress={() => {
                          // Navigate to related memory via chat pre-fill
                          onClose();
                          setTimeout(() => {
                            navigation.navigate('Chat', {
                              prefilledText: `Tell me about: "${item.snippet.substring(0, 60)}..."`,
                            });
                          }, 300);
                        }}
                      >
                        <Text style={s.relatedSnippet} numberOfLines={2}>{item.snippet}</Text>
                        <View style={s.relatedMeta}>
                          <Feather name={getSourceIcon(item.source_label || 'upload')} size={11} color={theme.colors.textTertiary} />
                          <Text style={s.relatedDate}>{formatDateShort(item.created_at)}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <Text style={s.relatedEmpty}>No related memories found yet.</Text>
                )}
              </View>
            )}
          </ScrollView>

          {/* Footer Actions */}
          {!isEditing && (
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
          )}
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
      maxHeight: '88%',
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
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    editHeaderButton: {
      padding: theme.spacing.xs,
      backgroundColor: theme.colors.primaryLight,
      borderRadius: theme.borderRadius.sm,
    },
    closeButton: {
      padding: theme.spacing.xs,
    },
    scrollArea: {
      maxHeight: 460,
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
    // ── Edit Mode ──
    editContainer: {
      marginBottom: theme.spacing.md,
    },
    editInput: {
      backgroundColor: theme.colors.background,
      borderWidth: 1.5,
      borderColor: theme.colors.primary,
      borderRadius: theme.borderRadius.md,
      fontSize: theme.typography.md.fontSize,
      lineHeight: 24,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textPrimary,
      padding: theme.spacing.md,
      minHeight: 160,
    },
    editActions: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    editCancelButton: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    editCancelText: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    editSaveButton: {
      flex: 2,
      alignItems: 'center',
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.primary,
    },
    editSaveText: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: '#FFFFFF',
    },
    // ── Metadata ──
    metaContainer: {
      backgroundColor: theme.colors.background,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: theme.spacing.xl,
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
    // ── Related Memories ──
    relatedSection: {
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      paddingTop: theme.spacing.lg,
    },
    relatedTitle: {
      fontSize: theme.typography.xs.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: theme.spacing.md,
    },
    relatedLoading: {
      paddingVertical: theme.spacing.md,
      alignItems: 'center',
    },
    relatedList: {
      gap: theme.spacing.sm,
    },
    relatedCard: {
      backgroundColor: theme.colors.background,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
    },
    relatedSnippet: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textPrimary,
      lineHeight: 20,
      marginBottom: theme.spacing.xs,
    },
    relatedMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    relatedDate: {
      fontSize: theme.typography.xs.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textTertiary,
    },
    relatedEmpty: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textTertiary,
      fontStyle: 'italic',
    },
    // ── Footer ──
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
