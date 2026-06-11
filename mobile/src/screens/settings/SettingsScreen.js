import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  SafeAreaView,
  Pressable,
  Alert,
  Modal,
  TextInput,
  Share,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import useAuth from '../../hooks/useAuth';
import useTheme from '../../hooks/useTheme';
import defaultTheme from '../../config/theme';
import api from '../../config/api';

/**
 * SettingsScreen
 *
 * Implements user preferences, memory statistics, account data export,
 * memory clear purges, and full account cascading deletion.
 */
export default function SettingsScreen() {
  const { logout, user } = useAuth();
  const { theme, isDark } = useTheme();

  const [stats, setStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Delete account double-confirmation states
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Fetch rich brain stats on screen focus
  const fetchStats = async () => {
    try {
      setIsLoadingStats(true);
      const response = await api.get('/account/stats');
      setStats(response.data);
    } catch (err) {
      console.warn('Failed to load brain statistics:', err.message);
      // Fallback: fetch basic count from memories endpoint
      try {
        const fallback = await api.get('/memories');
        const list = fallback.data?.memories || [];
        setStats({
          total: list.length,
          thisWeek: 0,
          thisMonth: 0,
          avgPerWeek: 0,
          inceptionDate: list[list.length - 1]?.created_at || null,
          sources: [],
        });
      } catch {}
    } finally {
      setIsLoadingStats(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  // Relative date converter helper
  const getRelativeTime = (dateStr) => {
    if (!dateStr) return 'Never';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
      if (diffHours === 0) {
        const diffMins = Math.floor(diffMs / (60 * 1000));
        return diffMins <= 1 ? 'Just now' : `${diffMins} mins ago`;
      }
      return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Export Data via system share sheet
  const handleExport = async () => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      
      const response = await api.get('/account/export');
      const plainText = response.data;

      await Share.share({
        title: 'Cerebryx Brain Export',
        message: typeof plainText === 'string' ? plainText : JSON.stringify(plainText),
      });
    } catch (err) {
      console.error('Export failed:', err);
      Alert.alert('Export Failed', 'We could not export your data. Please try again.');
    }
  };

  // Clear all memories confirmation Alert
  const handleClearMemories = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }

    Alert.alert(
      'Clear All Memories?',
      'Are you sure? This will delete all stored notes and vectors permanently. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete('/account/memories');
              if (Platform.OS !== 'web') {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              }
              Alert.alert('Cleared', 'All stored memories have been deleted.');
              fetchStats();
            } catch (err) {
              const msg = err.response?.data?.error || err.message || 'Failed to clear memories.';
              Alert.alert('Error', msg);
            }
          },
        },
      ]
    );
  };

  // Account deletion 2-step triggers
  const handleDeleteAccountStep1 = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }

    Alert.alert(
      'Delete Account Permanently?',
      'This will delete your login profile, all memories, and chat history. This action is absolute and irreversible.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Proceed',
          style: 'destructive',
          onPress: () => {
            setConfirmText('');
            setDeleteModalVisible(true);
          },
        },
      ]
    );
  };

  const handleConfirmDeleteAccount = async () => {
    if (confirmText !== 'DELETE') return;
    
    setIsDeletingAccount(true);
    try {
      await api.delete('/account');
      setDeleteModalVisible(false);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      
      // Logs user out of AuthContext, clearing storage values and navigating back to onboarding
      await logout();
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to delete account.';
      Alert.alert('Error', msg);
      setIsDeletingAccount(false);
    }
  };

  // Safe app version retrieval
  const appVersion = Constants.expoConfig?.version || Constants.manifest?.version || '1.0.0';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>Settings</Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          Manage your personal brain profile
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ACCOUNT SECTION */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Account</Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.row}>
            <View style={styles.rowLabelContainer}>
              <Feather name="mail" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>Email Address</Text>
            </View>
            <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
              {user?.email || 'Loading...'}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
          
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={logout}
          >
            <View style={styles.rowLabelContainer}>
              <Feather name="log-out" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>Log out</Text>
            </View>
            <Feather name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </Pressable>
        </View>

        {/* BRAIN INSIGHTS SECTION */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Brain Insights</Text>
        <View style={[styles.insightsCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          {isLoadingStats ? (
            <View style={styles.insightsLoading}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={[styles.insightsLoadingText, { color: theme.colors.textTertiary }]}>Analysing your brain...</Text>
            </View>
          ) : stats ? (
            <>
              {/* Big total + week/month row */}
              <View style={styles.insightsTopRow}>
                <View style={styles.insightsBigStat}>
                  <Text style={[styles.insightsBigNumber, { color: theme.colors.primary }]}>{stats.total}</Text>
                  <Text style={[styles.insightsBigLabel, { color: theme.colors.textSecondary }]}>total memories</Text>
                </View>
                <View style={styles.insightsMiniStats}>
                  <View style={[styles.insightsMiniCard, { backgroundColor: theme.colors.primaryLight }]}>
                    <Text style={[styles.insightsMiniNum, { color: theme.colors.primary }]}>{stats.thisWeek}</Text>
                    <Text style={[styles.insightsMiniLabel, { color: theme.colors.primary + 'AA' }]}>this week</Text>
                  </View>
                  <View style={[styles.insightsMiniCard, { backgroundColor: theme.colors.background }]}>
                    <Text style={[styles.insightsMiniNum, { color: theme.colors.textPrimary }]}>{stats.thisMonth}</Text>
                    <Text style={[styles.insightsMiniLabel, { color: theme.colors.textTertiary }]}>this month</Text>
                  </View>
                </View>
              </View>

              {/* Weekly average */}
              {stats.avgPerWeek > 0 && (
                <View style={[styles.avgRow, { borderTopColor: theme.colors.border }]}>
                  <Feather name="trending-up" size={14} color={theme.colors.textSecondary} />
                  <Text style={[styles.avgText, { color: theme.colors.textSecondary }]}>
                    Avg <Text style={{ color: theme.colors.textPrimary, fontWeight: '600' }}>{stats.avgPerWeek}</Text> memories/week
                    {stats.inceptionDate ? ` since ${new Date(stats.inceptionDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : ''}
                  </Text>
                </View>
              )}

              {/* Source breakdown */}
              {stats.sources.length > 0 && (
                <View style={[styles.sourcesSection, { borderTopColor: theme.colors.border }]}>
                  <Text style={[styles.sourcesTitle, { color: theme.colors.textSecondary }]}>By source</Text>
                  {stats.sources.map((src) => {
                    const pct = stats.total > 0 ? src.count / stats.total : 0;
                    const SOURCE_COLORS = {
                      'voice': '#0369A1',
                      'manual upload': theme.colors.primary,
                      'share': '#15803D',
                      'whatsapp': '#15803D',
                      'email': '#B91C1C',
                      'journal': '#B45309',
                      'meeting notes': '#6B21A8',
                    };
                    const barColor = SOURCE_COLORS[src.label] || theme.colors.primary;
                    return (
                      <View key={src.label} style={styles.sourceRow}>
                        <Text style={[styles.sourceLabel, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                          {src.label}
                        </Text>
                        <View style={[styles.sourceBarTrack, { backgroundColor: theme.colors.background }]}>
                          <View style={[styles.sourceBarFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: barColor }]} />
                        </View>
                        <Text style={[styles.sourceCount, { color: theme.colors.textTertiary }]}>{src.count}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </>
          ) : (
            <Text style={[styles.insightsEmpty, { color: theme.colors.textTertiary }]}>
              No memories saved yet. Start adding notes to see your brain stats.
            </Text>
          )}
        </View>

        {/* DATA EXPORT ROW */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>My Brain</Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={handleExport}
          >
            <View style={styles.rowLabelContainer}>
              <Feather name="download" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>Export my data</Text>
            </View>
            <Feather name="share-2" size={16} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        {/* DATA PRIVACY & ACCOUNT PURGING */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Danger Zone</Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={handleClearMemories}
          >
            <View style={styles.rowLabelContainer}>
              <Feather name="refresh-cw" size={16} color={theme.colors.accent} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.accent }]}>Clear all memories</Text>
            </View>
            <Feather name="alert-triangle" size={16} color={theme.colors.accent} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={handleDeleteAccountStep1}
          >
            <View style={styles.rowLabelContainer}>
              <Feather name="trash-2" size={16} color={theme.colors.error} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.error }]}>Delete account</Text>
            </View>
            <Feather name="x-circle" size={16} color={theme.colors.error} />
          </Pressable>
        </View>

        {/* ABOUT SECTION */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>About</Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.row}>
            <View style={styles.rowLabelContainer}>
              <Feather name="info" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>App Version</Text>
            </View>
            <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
              v{appVersion}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.columnRow}>
            <Text style={[styles.columnLabel, { color: theme.colors.textPrimary }]}>Data Privacy</Text>
            <Text style={[styles.columnText, { color: theme.colors.textSecondary }]}>
              Your memories are stored securely on Supabase. They are strictly user-isolated and only referenced to answer your questions.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* STEP 2 MODAL FOR ACCOUNT DELETION */}
      <Modal
        visible={deleteModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Feather name="alert-triangle" size={32} color={theme.colors.error} style={styles.modalIcon} />
            <Text style={[styles.modalTitle, { color: theme.colors.textPrimary }]}>Verify Deletion</Text>
            <Text style={[styles.modalSubtitle, { color: theme.colors.textSecondary }]}>
              Type <Text style={{ fontWeight: 'bold', color: theme.colors.textPrimary }}>DELETE</Text> below to confirm permanently purging your profile.
            </Text>
            
            <TextInput
              value={confirmText}
              onChangeText={setConfirmText}
              placeholder="DELETE"
              placeholderTextColor={theme.components.input.placeholderColor}
              autoCapitalize="characters"
              style={[
                styles.modalInput,
                {
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.background,
                },
              ]}
              editable={!isDeletingAccount}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setDeleteModalVisible(false)}
                disabled={isDeletingAccount}
                style={[styles.modalButton, styles.cancelButton, { borderColor: theme.colors.border }]}
              >
                <Text style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmDeleteAccount}
                disabled={confirmText !== 'DELETE' || isDeletingAccount}
                style={[
                  styles.modalButton,
                  styles.confirmButton,
                  { backgroundColor: theme.colors.error },
                  confirmText !== 'DELETE' && { opacity: 0.4 },
                ]}
              >
                {isDeletingAccount ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmButtonText}>Purge Account</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: defaultTheme.spacing.xl,
    paddingTop: defaultTheme.spacing.xl,
    paddingBottom: defaultTheme.spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: defaultTheme.typography.display.fontSize,
    lineHeight: defaultTheme.typography.display.lineHeight,
    fontWeight: defaultTheme.typography.bold,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: defaultTheme.typography.sm.fontSize,
    marginTop: defaultTheme.spacing.xs,
  },
  scrollContent: {
    padding: defaultTheme.spacing.lg,
    paddingBottom: defaultTheme.spacing.xxxl,
  },
  sectionLabel: {
    fontSize: defaultTheme.typography.xs.fontSize,
    fontWeight: defaultTheme.typography.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: defaultTheme.spacing.xl,
    marginBottom: defaultTheme.spacing.sm,
    paddingLeft: defaultTheme.spacing.xs,
  },
  sectionCard: {
    borderRadius: defaultTheme.borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    ...defaultTheme.shadows.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: defaultTheme.spacing.md,
    paddingHorizontal: defaultTheme.spacing.lg,
    minHeight: 52,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowIcon: {
    marginRight: defaultTheme.spacing.md,
  },
  rowLabel: {
    fontSize: defaultTheme.typography.md.fontSize,
    fontWeight: defaultTheme.typography.medium,
  },
  rowValue: {
    fontSize: defaultTheme.typography.sm.fontSize,
  },
  divider: {
    height: 0.5,
    marginHorizontal: defaultTheme.spacing.lg,
  },
  columnRow: {
    paddingVertical: defaultTheme.spacing.md,
    paddingHorizontal: defaultTheme.spacing.lg,
  },
  columnLabel: {
    fontSize: defaultTheme.typography.md.fontSize,
    fontWeight: defaultTheme.typography.medium,
    marginBottom: defaultTheme.spacing.xs,
  },
  columnText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    lineHeight: 18,
  },
  // Modal layout
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: defaultTheme.spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: defaultTheme.borderRadius.lg,
    borderWidth: 1,
    padding: defaultTheme.spacing.xl,
    alignItems: 'center',
    ...defaultTheme.shadows.lg,
  },
  modalIcon: {
    marginBottom: defaultTheme.spacing.md,
  },
  modalTitle: {
    fontSize: defaultTheme.typography.lg.fontSize,
    fontWeight: defaultTheme.typography.bold,
    marginBottom: defaultTheme.spacing.sm,
  },
  modalSubtitle: {
    fontSize: defaultTheme.typography.sm.fontSize,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: defaultTheme.spacing.lg,
  },
  modalInput: {
    width: '100%',
    height: 44,
    borderWidth: 1.5,
    borderRadius: defaultTheme.borderRadius.md,
    paddingHorizontal: defaultTheme.spacing.md,
    fontSize: defaultTheme.typography.md.fontSize,
    textAlign: 'center',
    fontWeight: defaultTheme.typography.bold,
    marginBottom: defaultTheme.spacing.xl,
  },
  modalActions: {
    flexDirection: 'row',
    width: '100%',
    gap: defaultTheme.spacing.md,
  },
  modalButton: {
    flex: 1,
    height: 40,
    borderRadius: defaultTheme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1.5,
  },
  cancelButtonText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    fontWeight: defaultTheme.typography.semiBold,
  },
  confirmButton: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: defaultTheme.typography.sm.fontSize,
    fontWeight: defaultTheme.typography.semiBold,
  },
  // ── Brain Insights Card ──
  insightsCard: {
    borderRadius: defaultTheme.borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    ...defaultTheme.shadows.sm,
  },
  insightsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: defaultTheme.spacing.xl,
    gap: defaultTheme.spacing.md,
  },
  insightsLoadingText: {
    fontSize: defaultTheme.typography.sm.fontSize,
  },
  insightsEmpty: {
    fontSize: defaultTheme.typography.sm.fontSize,
    padding: defaultTheme.spacing.xl,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 20,
  },
  insightsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: defaultTheme.spacing.lg,
  },
  insightsBigStat: {
    flex: 1,
  },
  insightsBigNumber: {
    fontSize: 48,
    fontWeight: '800',
    lineHeight: 52,
    letterSpacing: -1,
  },
  insightsBigLabel: {
    fontSize: defaultTheme.typography.sm.fontSize,
    marginTop: 2,
  },
  insightsMiniStats: {
    gap: defaultTheme.spacing.sm,
    alignItems: 'flex-end',
  },
  insightsMiniCard: {
    paddingVertical: defaultTheme.spacing.sm,
    paddingHorizontal: defaultTheme.spacing.md,
    borderRadius: defaultTheme.borderRadius.sm,
    alignItems: 'center',
    minWidth: 72,
  },
  insightsMiniNum: {
    fontSize: defaultTheme.typography.lg.fontSize,
    fontWeight: '700',
  },
  insightsMiniLabel: {
    fontSize: 10,
    marginTop: 1,
  },
  avgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: defaultTheme.spacing.sm,
    paddingHorizontal: defaultTheme.spacing.lg,
    paddingVertical: defaultTheme.spacing.md,
    borderTopWidth: 1,
  },
  avgText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    flex: 1,
  },
  sourcesSection: {
    borderTopWidth: 1,
    padding: defaultTheme.spacing.lg,
    paddingTop: defaultTheme.spacing.md,
    gap: defaultTheme.spacing.sm,
  },
  sourcesTitle: {
    fontSize: defaultTheme.typography.xs.fontSize,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: defaultTheme.spacing.xs,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: defaultTheme.spacing.sm,
  },
  sourceLabel: {
    fontSize: defaultTheme.typography.xs.fontSize,
    width: 90,
    textTransform: 'capitalize',
  },
  sourceBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  sourceBarFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 4,
  },
  sourceCount: {
    fontSize: defaultTheme.typography.xs.fontSize,
    width: 24,
    textAlign: 'right',
  },
});
