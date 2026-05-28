import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SectionList,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useFocusEffect, useRoute, useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import theme from '../../config/theme'; // visual tokens
import api from '../../config/api';
import MemoryCard from '../../components/memory/MemoryCard';
import MemoryModal from '../../components/memory/MemoryModal';

/**
 * TimelineScreen — Group and present all personal memories in a clean SectionList.
 * Groups by chronological period (Today, Yesterday, This Week, This Month, Older).
 * Provides E2E Pull-to-Refresh count fetches, Modal triggers, and empty states.
 */
export default function TimelineScreen() {
  const route = useRoute();
  const navigation = useNavigation();

  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal visual state
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Group memories into SectionList shape
  const getSections = useCallback(() => {
    if (memories.length === 0) return [];

    const todaySection = [];
    const yesterdaySection = [];
    const thisWeekSection = [];
    const thisMonthSection = [];
    const olderSection = [];

    const now = new Date();
    // Start of today (midnight)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    // Start of yesterday
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    // Start of this week (7 days ago)
    const thisWeekStart = todayStart - 7 * 24 * 60 * 60 * 1000;
    // Start of this month (30 days ago)
    const thisMonthStart = todayStart - 30 * 24 * 60 * 60 * 1000;

    memories.forEach((memory) => {
      const time = new Date(memory.created_at).getTime();

      if (time >= todayStart) {
        todaySection.push(memory);
      } else if (time >= yesterdayStart) {
        yesterdaySection.push(memory);
      } else if (time >= thisWeekStart) {
        thisWeekSection.push(memory);
      } else if (time >= thisMonthStart) {
        thisMonthSection.push(memory);
      } else {
        olderSection.push(memory);
      }
    });

    const sections = [];
    if (todaySection.length > 0) sections.push({ title: 'Today', data: todaySection });
    if (yesterdaySection.length > 0) sections.push({ title: 'Yesterday', data: yesterdaySection });
    if (thisWeekSection.length > 0) sections.push({ title: 'This Week', data: thisWeekSection });
    if (thisMonthSection.length > 0) sections.push({ title: 'This Month', data: thisMonthSection });
    if (olderSection.length > 0) sections.push({ title: 'Older', data: olderSection });

    return sections;
  }, [memories]);

  // Fetch from /memories endpoint
  const fetchMemories = async (showSkeleton = true) => {
    if (showSkeleton) setLoading(true);
    try {
      const response = await api.get('/memories');
      setMemories(response.data?.memories || []);
    } catch (err) {
      console.error('Error fetching memories timeline:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Re-fetch when screen focuses
  useFocusEffect(
    useCallback(() => {
      fetchMemories(memories.length === 0);
    }, [])
  );

  // Listen for direct deep links/route triggers from other screens (e.g. HomeScreen redirect)
  useEffect(() => {
    if (route.params?.selectedId && memories.length > 0) {
      const found = memories.find((m) => m.id === route.params.selectedId);
      if (found) {
        setSelectedMemory(found);
        setModalVisible(true);
        // Clear param to avoid opening it again
        navigation.setParams({ selectedId: null });
      }
    }
  }, [route.params?.selectedId, memories, navigation]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchMemories(false);
  };

  const handleMemoryCardPress = (memory) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSelectedMemory(memory);
    setModalVisible(true);
  };

  const handleMemoryDeleted = (deletedId) => {
    setMemories((prev) => prev.filter((m) => m.id !== deletedId));
  };

  const sections = getSections();

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Brain</Text>
        <Text style={styles.headerSubtitle}>
          {loading ? 'Calculating...' : `${memories.length} memories stored`}
        </Text>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Fetching memories...</Text>
        </View>
      ) : memories.length > 0 ? (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MemoryCard
              memory={item}
              onPress={() => handleMemoryCardPress(item)}
              onDelete={handleMemoryDeleted}
            />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <Text style={styles.sectionHeader}>{title}</Text>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
            />
          }
        />
      ) : (
        /* Designed Empty State from UX Specs */
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <Feather name="brain" size={32} color={theme.colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your brain is empty</Text>
          <Text style={styles.emptySubtitle}>
            Start by uploading some notes, or just have a conversation.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Upload')}
            style={({ pressed }) => [
              styles.emptyButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.emptyButtonText}>Add your first memory</Text>
          </Pressable>
        </View>
      )}

      {/* Memory Details Modal Sheet */}
      <MemoryModal
        visible={modalVisible}
        memory={selectedMemory}
        onClose={() => setModalVisible(false)}
        onDelete={handleMemoryDeleted}
        navigation={navigation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: theme.typography.display.fontSize,
    lineHeight: theme.typography.display.lineHeight,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.md.fontSize,
    color: theme.colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.huge,
  },
  sectionHeader: {
    fontSize: theme.typography.xs.fontSize,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.textSecondary,
    backgroundColor: theme.colors.background,
    paddingVertical: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.huge,
    paddingBottom: theme.spacing.huge,
  },
  emptyIconBg: {
    width: 68,
    height: 68,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    fontSize: theme.typography.lg.fontSize,
    fontWeight: theme.typography.semiBold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  emptySubtitle: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  emptyButton: {
    backgroundColor: theme.components.button.primary.background,
    borderRadius: theme.components.button.primary.borderRadius,
    minHeight: theme.components.button.primary.minHeight,
    paddingVertical: theme.components.button.primary.paddingVertical,
    paddingHorizontal: theme.components.button.primary.paddingHorizontal,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
