import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Animated,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useTheme from '../../hooks/useTheme';
import defaultTheme from '../../config/theme';
import api from '../../config/api';

const REFLECTION_PROMPTS = [
  'What did you decide after this?',
  'How has this changed what you think?',
  'What would you add to this today?',
  'Have you acted on this yet?',
  'What connects this to something else you know?',
];

function MemoryCard({ memory, index, total, theme, onRemembered, onForgot, onAskAbout }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prompt = REFLECTION_PROMPTS[index % REFLECTION_PROMPTS.length];

  const relativeDate = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handlePress = (cb) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(cb);
  };

  const sourceIcon = {
    voice: 'mic',
    'voice note': 'mic',
    'manual upload': 'file-text',
    share: 'share-2',
    email: 'mail',
    journal: 'book',
    meeting: 'users',
  }[memory.source_label] || 'circle';

  return (
    <Animated.View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, transform: [{ scale: scaleAnim }] }]}>
      {/* Card header */}
      <View style={styles.cardHeader}>
        <View style={[styles.sourceChip, { backgroundColor: theme.colors.background }]}>
          <Feather name={sourceIcon} size={11} color={theme.colors.textTertiary} />
          <Text style={[styles.sourceText, { color: theme.colors.textTertiary }]}>
            {memory.source_label || 'memory'}
          </Text>
        </View>
        <Text style={[styles.cardDate, { color: theme.colors.textTertiary }]}>
          {relativeDate(memory.created_at)}
        </Text>
        <Text style={[styles.cardProgress, { color: theme.colors.textTertiary }]}>
          {index + 1}/{total}
        </Text>
      </View>

      {/* Memory text */}
      <ScrollView style={styles.cardBody} showsVerticalScrollIndicator={false}>
        <Text style={[styles.cardText, { color: theme.colors.textPrimary }]} selectable>
          {memory.chunk_text}
        </Text>
      </ScrollView>

      {/* Reflection prompt */}
      <View style={[styles.reflectionRow, { backgroundColor: theme.colors.primaryLight }]}>
        <Feather name="help-circle" size={13} color={theme.colors.primary} />
        <Text style={[styles.reflectionText, { color: theme.colors.primary }]}>{prompt}</Text>
      </View>

      {/* Ask about this */}
      <Pressable
        style={({ pressed }) => [styles.askButton, { borderColor: theme.colors.border, opacity: pressed ? 0.7 : 1 }]}
        onPress={() => handlePress(() => onAskAbout(memory))}
      >
        <Feather name="message-circle" size={15} color={theme.colors.textSecondary} />
        <Text style={[styles.askButtonText, { color: theme.colors.textSecondary }]}>Ask about this</Text>
      </Pressable>

      {/* Review actions */}
      <View style={styles.cardActions}>
        <Pressable
          style={({ pressed }) => [styles.forgotButton, { borderColor: theme.colors.border, opacity: pressed ? 0.7 : 1 }]}
          onPress={() => handlePress(() => onForgot(memory.id))}
        >
          <Feather name="refresh-ccw" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.forgotText, { color: theme.colors.textSecondary }]}>Revisit</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.rememberedButton, { backgroundColor: theme.colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={() => handlePress(() => onRemembered(memory.id))}
        >
          <Feather name="check" size={16} color="#FFFFFF" />
          <Text style={styles.rememberedText}>Got it</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export default function DailyBriefScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();

  const [memories, setMemories] = useState([]);
  const [dueCount, setDueCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [reviewedIds, setReviewedIds] = useState(new Set());
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const loadBrief = async () => {
    try {
      setIsLoading(true);
      setIsComplete(false);
      setCurrentIndex(0);
      setReviewedIds(new Set());
      const response = await api.get('/memories/brief');
      setMemories(response.data?.memories || []);
      setDueCount(response.data?.dueCount || 0);
    } catch (err) {
      console.warn('Failed to load daily brief:', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadBrief(); }, []));

  const advanceCard = useCallback(() => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
      setCurrentIndex((prev) => {
        const next = prev + 1;
        if (next >= memories.length) {
          setIsComplete(true);
        }
        return next;
      });
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  }, [memories.length, fadeAnim]);

  const handleRemembered = useCallback(async (id) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setReviewedIds((prev) => new Set([...prev, id]));
    try { await api.post(`/memories/${id}/reviewed`, { quality: 1 }); } catch {}
    advanceCard();
  }, [advanceCard]);

  const handleForgot = useCallback(async (id) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    try { await api.post(`/memories/${id}/reviewed`, { quality: 0 }); } catch {}
    advanceCard();
  }, [advanceCard]);

  const handleAskAbout = useCallback((memory) => {
    navigation.navigate('Chat', {
      prefillMessage: `Tell me more about: "${memory.chunk_text.substring(0, 120)}"`,
    });
  }, [navigation]);

  const currentMemory = memories[currentIndex];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            ☀️ Morning Brain Brief
          </Text>
          <Text style={[styles.headerSub, { color: theme.colors.textSecondary }]}>
            {dueCount > 0 ? `${dueCount} memories due for review` : 'Your brain\'s daily digest'}
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Feather name="x" size={20} color={theme.colors.textSecondary} />
        </Pressable>
      </View>

      {/* Progress bar */}
      {!isLoading && memories.length > 0 && (
        <View style={[styles.progressTrack, { backgroundColor: theme.colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: theme.colors.primary,
                width: `${Math.min(100, (currentIndex / memories.length) * 100)}%`,
              },
            ]}
          />
        </View>
      )}

      <View style={styles.content}>
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.stateText, { color: theme.colors.textSecondary }]}>
              Preparing your brain brief...
            </Text>
          </View>
        ) : isComplete || currentIndex >= memories.length ? (
          /* Completion state */
          <View style={styles.centerState}>
            <View style={[styles.completionIcon, { backgroundColor: theme.colors.primaryLight }]}>
              <Feather name="check-circle" size={40} color={theme.colors.primary} />
            </View>
            <Text style={[styles.completionTitle, { color: theme.colors.textPrimary }]}>
              Brain refreshed ✓
            </Text>
            <Text style={[styles.completionSub, { color: theme.colors.textSecondary }]}>
              You reviewed {reviewedIds.size} memor{reviewedIds.size === 1 ? 'y' : 'ies'} today.
              {'\n'}Keep it up — consistency builds the habit.
            </Text>

            <Pressable
              style={[styles.doneButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.doneButtonText}>Back to app</Text>
            </Pressable>

            <Pressable
              style={styles.reviewAgainLink}
              onPress={loadBrief}
            >
              <Text style={[styles.reviewAgainText, { color: theme.colors.textTertiary }]}>
                Review again
              </Text>
            </Pressable>
          </View>
        ) : memories.length === 0 ? (
          /* Empty state */
          <View style={styles.centerState}>
            <Feather name="inbox" size={40} color={theme.colors.textTertiary} />
            <Text style={[styles.stateTitle, { color: theme.colors.textPrimary }]}>No memories yet</Text>
            <Text style={[styles.stateText, { color: theme.colors.textSecondary }]}>
              Start capturing thoughts and your daily brief will appear here each morning.
            </Text>
            <Pressable
              style={[styles.doneButton, { backgroundColor: theme.colors.primary, marginTop: 24 }]}
              onPress={() => navigation.navigate('Upload')}
            >
              <Feather name="plus" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.doneButtonText}>Add your first memory</Text>
            </Pressable>
          </View>
        ) : (
          /* Card */
          <Animated.View style={[styles.cardWrap, { opacity: fadeAnim }]}>
            <MemoryCard
              memory={currentMemory}
              index={currentIndex}
              total={memories.length}
              theme={theme}
              onRemembered={handleRemembered}
              onForgot={handleForgot}
              onAskAbout={handleAskAbout}
            />
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: defaultTheme.spacing.xl,
    paddingTop: defaultTheme.spacing.xl,
    paddingBottom: defaultTheme.spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: defaultTheme.typography.lg.fontSize,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: defaultTheme.typography.sm.fontSize,
    marginTop: 2,
  },
  closeBtn: {
    padding: defaultTheme.spacing.sm,
    marginTop: -4,
  },
  progressTrack: {
    height: 3,
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    minWidth: 4,
    transition: 'width 0.3s ease',
  },
  content: {
    flex: 1,
    padding: defaultTheme.spacing.lg,
  },
  cardWrap: {
    flex: 1,
  },
  card: {
    flex: 1,
    borderRadius: defaultTheme.borderRadius.lg,
    borderWidth: 1,
    padding: defaultTheme.spacing.xl,
    ...defaultTheme.shadows.md,
    gap: defaultTheme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: defaultTheme.spacing.sm,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: defaultTheme.spacing.sm,
    paddingVertical: 3,
    borderRadius: 99,
  },
  sourceText: {
    fontSize: 10,
    textTransform: 'capitalize',
  },
  cardDate: {
    fontSize: 11,
    flex: 1,
  },
  cardProgress: {
    fontSize: 11,
  },
  cardBody: {
    flex: 1,
    maxHeight: 220,
  },
  cardText: {
    fontSize: defaultTheme.typography.md.fontSize,
    lineHeight: 24,
    letterSpacing: 0.1,
  },
  reflectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: defaultTheme.spacing.sm,
    padding: defaultTheme.spacing.md,
    borderRadius: defaultTheme.borderRadius.sm,
  },
  reflectionText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    fontStyle: 'italic',
    flex: 1,
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: defaultTheme.spacing.sm,
    paddingVertical: defaultTheme.spacing.sm,
    borderRadius: defaultTheme.borderRadius.md,
    borderWidth: 1,
  },
  askButtonText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    gap: defaultTheme.spacing.md,
  },
  forgotButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: defaultTheme.spacing.sm,
    paddingVertical: defaultTheme.spacing.md,
    borderRadius: defaultTheme.borderRadius.md,
    borderWidth: 1,
  },
  forgotText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    fontWeight: '500',
  },
  rememberedButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: defaultTheme.spacing.sm,
    paddingVertical: defaultTheme.spacing.md,
    borderRadius: defaultTheme.borderRadius.md,
    ...defaultTheme.shadows.sm,
  },
  rememberedText: {
    color: '#FFFFFF',
    fontSize: defaultTheme.typography.sm.fontSize,
    fontWeight: '600',
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: defaultTheme.spacing.xl,
    gap: defaultTheme.spacing.md,
  },
  completionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: defaultTheme.spacing.sm,
  },
  completionTitle: {
    fontSize: defaultTheme.typography.xl.fontSize,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  completionSub: {
    fontSize: defaultTheme.typography.md.fontSize,
    lineHeight: 22,
    textAlign: 'center',
  },
  stateTitle: {
    fontSize: defaultTheme.typography.lg.fontSize,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: defaultTheme.spacing.md,
  },
  stateText: {
    fontSize: defaultTheme.typography.md.fontSize,
    lineHeight: 22,
    textAlign: 'center',
  },
  doneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: defaultTheme.spacing.md,
    paddingHorizontal: defaultTheme.spacing.xl,
    borderRadius: defaultTheme.borderRadius.md,
    marginTop: defaultTheme.spacing.md,
    ...defaultTheme.shadows.sm,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: defaultTheme.typography.md.fontSize,
    fontWeight: '600',
  },
  reviewAgainLink: {
    padding: defaultTheme.spacing.sm,
    marginTop: 4,
  },
  reviewAgainText: {
    fontSize: defaultTheme.typography.sm.fontSize,
    textDecorationLine: 'underline',
  },
});
