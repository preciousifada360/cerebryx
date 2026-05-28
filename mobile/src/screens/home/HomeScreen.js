import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import api from '../../config/api';
import theme from '../../config/theme'; // visual tokens
import MemoryCard from '../../components/memory/MemoryCard';

export default function HomeScreen({ navigation }) {
  const [memoryCount, setMemoryCount] = useState(0);
  const [recentMemories, setRecentMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Time-of-day greeting generator
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good morning';
    if (hours < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Fetch count and recent memories from backend with fallback support
  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/memories?limit=3&sort=recent');
      setMemoryCount(response.data?.total || 0);
      setRecentMemories(response.data?.memories || []);
    } catch (err) {
      console.warn('GET /memories not fully wired yet (Day 10 task), using mock fallback.');
      
      // Fallback dashboard state for early testing
      setMemoryCount(3);
      setRecentMemories([
        {
          id: '1',
          chunk_text: 'Weekly sync with the team. Key decisions: launch pushed to Q3, Sarah leading design sprint. Budget approved for new tools.',
          created_at: new Date().toISOString(),
          source_label: 'upload',
        },
        {
          id: '2',
          chunk_text: 'Meeting notes on Cerebryx database architecture: pgvector with 1536 dims for text-embedding-3-small.',
          created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          source_label: 'upload',
        },
        {
          id: '3',
          chunk_text: 'Spoke to Jane about marketing: launch planning for beta testers starts early June.',
          created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          source_label: 'chat',
        },
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refresh data whenever screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  // UI Skeleton Loader Component
  const SkeletonLoader = () => (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3].map((key) => (
        <View key={key} style={styles.skeletonCard}>
          <View style={styles.skeletonHeader}>
            <View style={styles.skeletonBadge} />
            <View style={styles.skeletonDate} />
          </View>
          <View style={styles.skeletonLine} />
          <View style={[styles.skeletonLine, { width: '80%' }]} />
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* 1. Header Greeting Section */}
        <View style={styles.headerBlock}>
          <Text style={styles.greetingText}>{getGreeting()}</Text>
          <Text style={styles.subheaderText}>
            {loading ? 'Counting memories...' : `Your brain has ${memoryCount} memories`}
          </Text>
        </View>

        {/* 2. Quick Ask Bar */}
        <View style={styles.askSection}>
          <Text style={styles.sectionLabel}>Ask anything</Text>
          <Pressable
            style={styles.askBar}
            onPress={() => navigation.navigate('Chat', { focusInput: true })}
          >
            <Text style={styles.askPlaceholder}>What did I say about...</Text>
            <Feather name="arrow-right" size={18} color={theme.colors.primary} />
          </Pressable>
        </View>

        {/* 3. Recent Memories Section */}
        <View style={styles.memoriesSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recent memories</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Timeline')}
              activeOpacity={0.7}
            >
              <Text style={styles.seeAllLink}>See all →</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <SkeletonLoader />
          ) : recentMemories.length > 0 ? (
            recentMemories.map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                onPress={() => navigation.navigate('Timeline', { selectedId: memory.id })}
              />
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Nothing stored yet</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Upload')}
                activeOpacity={0.7}
              >
                <Text style={styles.emptyCta}>Add your first memory →</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 4. Quick Actions Row */}
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.actionCard}
            onPress={() => navigation.navigate('Upload')}
          >
            <View style={styles.actionIconBg}>
              <Feather name="upload" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Upload notes</Text>
          </Pressable>

          <Pressable
            style={styles.actionCard}
            onPress={() => navigation.navigate('Upload', { openVoice: true })}
          >
            <View style={styles.actionIconBg}>
              <Feather name="mic" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Voice note</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Inline utility TouchableOpacity substitute to keep clean imports
const TouchableOpacity = ({ children, style, ...props }) => (
  <Pressable style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} {...props}>
    {children}
  </Pressable>
);

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContainer: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  headerBlock: {
    marginBottom: theme.spacing.xl,
  },
  greetingText: {
    fontSize: theme.typography.display.fontSize,
    lineHeight: theme.typography.display.lineHeight,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
    letterSpacing: -0.5,
  },
  subheaderText: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  askSection: {
    marginBottom: theme.spacing.xl,
  },
  sectionLabel: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    fontWeight: theme.typography.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  askBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 48,
    ...theme.shadows.sm,
  },
  askPlaceholder: {
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textTertiary,
  },
  memoriesSection: {
    marginBottom: theme.spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.typography.lg.fontSize,
    lineHeight: theme.typography.lg.lineHeight,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.textPrimary,
  },
  seeAllLink: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.accent,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.borderStrong,
  },
  emptyText: {
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  emptyCta: {
    fontSize: theme.typography.sm.fontSize,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 100,
    ...theme.shadows.sm,
  },
  actionIconBg: {
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  actionLabel: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: theme.typography.sm.lineHeight,
    fontWeight: theme.typography.medium,
    color: theme.colors.textPrimary,
  },
  skeletonContainer: {
    width: '100%',
  },
  skeletonCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  skeletonBadge: {
    width: 60,
    height: 18,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
  },
  skeletonDate: {
    width: 80,
    height: 14,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
  },
  skeletonLine: {
    height: 14,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
    width: '100%',
  },
});
