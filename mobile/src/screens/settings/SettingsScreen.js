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

  const [memoryCount, setMemoryCount] = useState(0);
  const [lastMemoryDate, setLastMemoryDate] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Delete account double-confirmation states
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Fetch memory stats on screen focus
  const fetchStats = async () => {
    try {
      setIsLoadingStats(true);
      const response = await api.get('/memories');
      const memoriesList = response.data?.memories || [];
      setMemoryCount(memoriesList.length);
      
      if (memoriesList.length > 0) {
        // First item is the latest due to DESC sort order
        setLastMemoryDate(memoriesList[0].created_at);
      } else {
        setLastMemoryDate(null);
      }
    } catch (err) {
      console.warn('Failed to load memory statistics:', err.message);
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

        {/* MY BRAIN SECTION */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>My Brain</Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.row}>
            <View style={styles.rowLabelContainer}>
              <Feather name="database" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>Total memories</Text>
            </View>
            {isLoadingStats ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                {memoryCount} {memoryCount === 1 ? 'memory' : 'memories'}
              </Text>
            )}
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.row}>
            <View style={styles.rowLabelContainer}>
              <Feather name="clock" size={16} color={theme.colors.textSecondary} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>Last memory added</Text>
            </View>
            {isLoadingStats ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                {getRelativeTime(lastMemoryDate)}
              </Text>
            )}
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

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
});
