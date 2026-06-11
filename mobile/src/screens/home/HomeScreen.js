import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  cancelAnimation,
} from 'react-native-reanimated';
import api from '../../config/api';
import useTheme from '../../hooks/useTheme';
import MemoryCard from '../../components/memory/MemoryCard';

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const [memoryCount, setMemoryCount] = useState(0);
  const [recentMemories, setRecentMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good morning';
    if (hours < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/memories?limit=3&sort=recent');
      setMemoryCount(response.data?.total || 0);
      setRecentMemories(response.data?.memories || []);
    } catch (err) {
      console.warn('Failed to load dashboard data:', err.message);
      setMemoryCount(0);
      setRecentMemories([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  // Shimmer animation for skeleton loader
  const shimmerOpacity = useSharedValue(0.3);
  React.useEffect(() => {
    shimmerOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800 }),
        withTiming(0.3, { duration: 800 })
      ),
      -1
    );
    // Cancel the infinite repeat when the skeleton unmounts to prevent leaks
    return () => cancelAnimation(shimmerOpacity);
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: shimmerOpacity.value,
  }));

  const SkeletonLoader = () => (
    <View>
      {[1, 2, 3].map((key) => (
        <Animated.View key={key} style={[s.skeletonCard, shimmerStyle]}>
          <View style={s.skeletonHeader}>
            <View style={s.skeletonBadge} />
            <View style={s.skeletonDate} />
          </View>
          <View style={s.skeletonLine} />
          <View style={[s.skeletonLine, { width: '80%' }]} />
        </Animated.View>
      ))}
    </View>
  );

  // NOTE: TouchableOpacity imported from React Native above — do not redefine inline.

  const s = makeStyles(theme);

  return (
    <SafeAreaView style={s.safeArea}>
      <ScrollView
        contentContainerStyle={s.scrollContainer}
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
        <LinearGradient
          colors={[`${theme.colors.primary}14`, 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={s.headerGradient}
        >
          <View style={s.headerBlock}>
            <Text style={s.greetingText}>{getGreeting()}</Text>
            <Text style={s.subheaderText}>
              {loading ? 'Counting memories...' : `Your brain has ${memoryCount} memories`}
            </Text>
          </View>
        </LinearGradient>

        {/* 2. Quick Ask Bar */}
        <View style={s.askSection}>
          <Text style={s.sectionLabel}>Ask anything</Text>
          <Pressable
            style={s.askBar}
            onPress={() => navigation.navigate('Chat', { focusInput: true })}
            accessibilityLabel="Ask your brain a question"
            accessibilityRole="button"
            accessibilityHint="Opens the chat screen with keyboard focused"
          >
            <Text style={s.askPlaceholder}>What did I say about...</Text>
            <Feather name="arrow-right" size={18} color={theme.colors.primary} />
          </Pressable>
        </View>

        {/* 3. Recent Memories Section */}
        <View style={s.memoriesSection}>
          <View style={s.sectionHeaderRow}>
            <Text style={s.sectionTitle}>Recent memories</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Timeline')} activeOpacity={0.7}>
              <Text style={s.seeAllLink}>See all →</Text>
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
            <View style={s.emptyCard}>
              <Text style={s.emptyText}>Nothing stored yet</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Upload')} activeOpacity={0.7}>
                <Text style={s.emptyCta}>Add your first memory →</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 4. Quick Actions Row */}
        <View style={s.actionsRow}>
          <Pressable style={s.actionCard} onPress={() => navigation.navigate('Upload')}>
            <View style={s.actionIconBg}>
              <Feather name="upload" size={20} color={theme.colors.primary} />
            </View>
            <Text style={s.actionLabel}>Upload notes</Text>
          </Pressable>

          <Pressable
            style={s.actionCard}
            onPress={() => navigation.navigate('Upload', { openVoice: true })}
          >
            <View style={s.actionIconBg}>
              <Feather name="mic" size={20} color={theme.colors.primary} />
            </View>
            <Text style={s.actionLabel}>Voice note</Text>
          </Pressable>

          <Pressable
            style={s.actionCard}
            onPress={() => navigation.navigate('DailyBrief')}
          >
            <View style={s.actionIconBg}>
              <Feather name="sun" size={20} color={theme.colors.primary} />
            </View>
            <Text style={s.actionLabel}>Brain Brief</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContainer: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: 0,
      paddingBottom: theme.spacing.xxl,
    },
    headerGradient: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      marginHorizontal: -theme.spacing.xl,
      marginBottom: theme.spacing.md,
    },
    headerBlock: {
      marginBottom: 0,
    },
    greetingText: {
      fontSize: theme.typography.display.fontSize,
      lineHeight: theme.typography.display.lineHeight,
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.textPrimary,
      letterSpacing: -0.5,
    },
    subheaderText: {
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
    },
    askSection: {
      marginBottom: theme.spacing.xl,
    },
    sectionLabel: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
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
      fontFamily: theme.typography.fontFamily,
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
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textPrimary,
    },
    seeAllLink: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilySemiBold,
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
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.xs,
    },
    emptyCta: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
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
      borderRadius: 9999,
      backgroundColor: theme.colors.primaryLight,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: theme.spacing.xs,
    },
    actionLabel: {
      fontSize: theme.typography.sm.fontSize,
      lineHeight: theme.typography.sm.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textPrimary,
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
