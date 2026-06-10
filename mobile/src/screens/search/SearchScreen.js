import React, { useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  SafeAreaView,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import useTheme from '../../hooks/useTheme';
import api from '../../config/api';
import MemoryCard from '../../components/memory/MemoryCard';
import MemoryModal from '../../components/memory/MemoryModal';
import EmptyState from '../../components/ui/EmptyState';

const SOURCE_FILTERS = [
  { key: 'all', label: 'All', icon: 'layers' },
  { key: 'upload', label: 'Upload', icon: 'file-text' },
  { key: 'voice', label: 'Voice', icon: 'mic' },
  { key: 'chat', label: 'Chat', icon: 'message-square' },
  { key: 'journal', label: 'Journal', icon: 'book-open' },
];

export default function SearchScreen({ navigation }) {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeSource, setActiveSource] = useState('all');
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const debounceRef = useRef(null);

  const performSearch = useCallback(async (searchText, source) => {
    if (!searchText || searchText.trim().length < 2) {
      setResults([]);
      setTotal(0);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      const params = { q: searchText.trim() };
      if (source && source !== 'all') {
        params.source = source;
      }
      const response = await api.get('/memories/search', { params });
      setResults(response.data.memories || []);
      setTotal(response.data.total || 0);
    } catch (err) {
      console.error('Search failed:', err);
      setResults([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleTextChange = (text) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      performSearch(text, activeSource);
    }, 400);
  };

  const handleSourceFilter = (sourceKey) => {
    setActiveSource(sourceKey);
    if (query.trim().length >= 2) {
      performSearch(query, sourceKey);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setTotal(0);
    setHasSearched(false);
  };

  const handleMemoryPress = (memory) => {
    setSelectedMemory(memory);
    setModalVisible(true);
  };

  const handleMemoryDeleted = (deletedId) => {
    setResults((prev) => prev.filter((m) => m.id !== deletedId));
    setTotal((prev) => Math.max(0, prev - 1));
  };

  const s = makeStyles(theme);

  return (
    <SafeAreaView style={s.safeArea}>
      {/* Header with Gradient */}
      <LinearGradient
        colors={[`${theme.colors.primary}14`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={s.headerGradient}
      >
        <Text style={s.headerTitle}>Search</Text>
        <Text style={s.headerSubtitle}>Find anything in your brain</Text>
      </LinearGradient>

      {/* Search Bar */}
      <View style={s.searchContainer}>
        <View style={s.searchBar}>
          <Feather name="search" size={18} color={theme.colors.textTertiary} />
          <TextInput
            style={s.searchInput}
            placeholder="Search memories..."
            placeholderTextColor={theme.colors.textTertiary}
            value={query}
            onChangeText={handleTextChange}
            returnKeyType="search"
            onSubmitEditing={() => {
              Keyboard.dismiss();
              performSearch(query, activeSource);
            }}
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={handleClear} hitSlop={8}>
              <Feather name="x" size={18} color={theme.colors.textTertiary} />
            </Pressable>
          )}
        </View>

        {/* Source Filter Pills */}
        <FlatList
          data={SOURCE_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.key}
          contentContainerStyle={s.pillsContainer}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleSourceFilter(item.key)}
              style={[
                s.pill,
                activeSource === item.key && s.pillActive,
              ]}
            >
              <Feather
                name={item.icon}
                size={12}
                color={activeSource === item.key ? '#FFFFFF' : theme.colors.textSecondary}
              />
              <Text
                style={[
                  s.pillText,
                  activeSource === item.key && s.pillTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {/* Results */}
      <View style={s.resultsContainer}>
        {loading ? (
          <View style={s.centered}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={s.loadingText}>Searching...</Text>
          </View>
        ) : hasSearched && results.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="No results found"
            subtitle={`No memories matching "${query}" were found. Try a different keyword.`}
          />
        ) : hasSearched ? (
          <>
            <Text style={s.resultCount}>
              {total} {total === 1 ? 'result' : 'results'} found
            </Text>
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              contentContainerStyle={s.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <Animated.View entering={FadeInDown.delay(index < 10 ? index * 50 : 0).duration(300)}>
                  <MemoryCard
                    memory={item}
                    onPress={() => handleMemoryPress(item)}
                    onDelete={handleMemoryDeleted}
                  />
                </Animated.View>
              )}
            />
          </>
        ) : (
          <View style={s.centered}>
            <View style={s.hintIconCircle}>
              <Feather name="search" size={28} color={theme.colors.textTertiary} />
            </View>
            <Text style={s.hintTitle}>Search your memories</Text>
            <Text style={s.hintSubtitle}>
              Type at least 2 characters to search across all your stored notes and voice memos.
            </Text>
          </View>
        )}
      </View>

      {/* Memory Modal */}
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

const makeStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    headerGradient: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
    },
    headerTitle: {
      fontSize: theme.typography.display.fontSize,
      lineHeight: theme.typography.display.lineHeight,
      fontFamily: theme.typography.fontFamilyBold,
      color: theme.colors.textPrimary,
      letterSpacing: -0.5,
    },
    headerSubtitle: {
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    searchContainer: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      height: 48,
    },
    searchInput: {
      flex: 1,
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textPrimary,
      marginLeft: theme.spacing.sm,
      paddingVertical: 0,
    },
    pillsContainer: {
      paddingTop: theme.spacing.md,
      gap: 8,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      gap: 5,
    },
    pillActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    pillText: {
      fontSize: 12,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    pillTextActive: {
      color: '#FFFFFF',
    },
    resultsContainer: {
      flex: 1,
    },
    resultCount: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textTertiary,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.sm,
    },
    listContent: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xxl,
    },
    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    },
    loadingText: {
      marginTop: theme.spacing.md,
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    hintIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: theme.spacing.lg,
    },
    hintTitle: {
      fontSize: 18,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textPrimary,
      marginBottom: 8,
    },
    hintSubtitle: {
      fontSize: theme.typography.sm.fontSize,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      maxWidth: 260,
      lineHeight: 20,
    },
  });
