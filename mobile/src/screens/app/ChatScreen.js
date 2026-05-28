import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';

import { useRoute, useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import theme from '../../config/theme';
import useChat from '../../hooks/useChat';
import MessageBubble from '../../components/chat/MessageBubble';
import TypingIndicator from '../../components/chat/TypingIndicator';
import ChatInput from '../../components/chat/ChatInput';

/**
 * Premium ChatScreen delivering word-by-word grounding and citations.
 * Automatically loads history, binds keyboard avoiders, and manages empty state layouts.
 */
export default function ChatScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const flatListRef = useRef(null);
  
  const {
    messages,
    isStreaming,
    error,
    isLoading,
    inputText,
    setInputText,
    sendMessage,
    loadHistory,
    isOffline,
  } = useChat();

  // Load message logs on mount
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Offline banner slide-down timing and layout styles
  const bannerProgress = useSharedValue(0);

  useEffect(() => {
    bannerProgress.value = withTiming(isOffline ? 1 : 0, { duration: 200 });
  }, [isOffline]);

  const animatedBannerStyle = useAnimatedStyle(() => {
    return {
      height: bannerProgress.value * 36,
      opacity: bannerProgress.value,
      overflow: 'hidden',
    };
  });

  // Connection recovery Toast animation timing
  const prevOfflineRef = useRef(false);
  const [showOnlineToast, setShowOnlineToast] = React.useState(false);
  const toastProgress = useSharedValue(0);

  useEffect(() => {
    if (prevOfflineRef.current && !isOffline) {
      setShowOnlineToast(true);
      const timer = setTimeout(() => {
        setShowOnlineToast(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
    prevOfflineRef.current = isOffline;
  }, [isOffline]);

  useEffect(() => {
    toastProgress.value = withTiming(showOnlineToast ? 1 : 0, { duration: 250 });
  }, [showOnlineToast]);

  const animatedToastStyle = useAnimatedStyle(() => {
    return {
      opacity: toastProgress.value,
      transform: [
        { translateY: (1 - toastProgress.value) * 20 }
      ],
    };
  });

  // Focus trigger via navigation params (e.g. from Quick Ask or dashboard redirects)
  const shouldFocusInput = route.params?.focusInput || false;

  useEffect(() => {
    if (route.params?.prefilledText) {
      setInputText(route.params.prefilledText);
      navigation.setParams({ prefilledText: null });
    }
  }, [route.params?.prefilledText, setInputText, navigation]);

  const handleSelectSource = (snippet) => {
    // Populate the search input with the tapped citation's snippet
    setInputText(snippet);
  };

  const renderItem = ({ item }) => {
    // If assistant message is optimistic during SSE initialization, show typing loader bubble
    if (item.role === 'assistant' && item.isStreaming && !item.content) {
      return <TypingIndicator />;
    }
    return (
      <MessageBubble
        message={item}
        onSelectSource={handleSelectSource}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.keyboardContainer}
      >
        {/* Simple Header Bar */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Cerebryx Brain</Text>
          <Text style={styles.headerSubtitle}>Grounded personal memory assistant</Text>
        </View>

        {/* Offline Warning Banner */}
        <Animated.View style={[styles.offlineBanner, animatedBannerStyle]}>
          <Text style={styles.offlineText}>You're offline — reconnect to send messages</Text>
        </Animated.View>

        {/* Messaging Area */}
        <View style={styles.listContainer}>
          {isLoading && messages.length === 0 ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Synthesizing your memories...</Text>
            </View>
          ) : messages.length === 0 ? (
            <EmptyState />
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              renderItem={renderItem}
              keyExtractor={(item) => item.id}
              inverted
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </View>

        {/* Floating Back Online Toast */}
        {showOnlineToast && (
          <Animated.View style={[styles.toastContainer, animatedToastStyle]}>
            <View style={styles.toast}>
              <Feather name="check-circle" size={16} color="#FFFFFF" style={styles.toastIcon} />
              <Text style={styles.toastText}>Back online</Text>
            </View>
          </Animated.View>
        )}

        {/* Warning Indicator */}
        {error && (
          <View style={styles.errorBanner}>
            <Feather name="alert-circle" size={16} color={theme.colors.error} style={styles.errorIcon} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Input Bar */}
        <ChatInput
          onSend={sendMessage}
          isStreaming={isStreaming}
          value={inputText}
          onChangeText={setInputText}
          autoFocus={shouldFocusInput}
          isOffline={isOffline}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/**
 * Premium Notion-meets-Arc styled EmptyState when chat is blank.
 */
function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Feather name="cpu" size={32} color={theme.colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>Your brain is connected</Text>
      <Text style={styles.emptySub}>
        Ask anything to search and synthesize your stored notes, facts, and documents in real time.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  headerTitle: {
    fontSize: theme.typography.lg.fontSize,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingVertical: theme.spacing.md,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.sm,
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.medium,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.errorLight,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderTopWidth: 1,
    borderColor: theme.colors.error,
  },
  errorIcon: {
    marginRight: theme.spacing.sm,
  },
  errorText: {
    fontSize: theme.typography.sm.fontSize,
    color: theme.colors.error,
    fontWeight: theme.typography.medium,
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xxl,
  },
  emptyIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  emptyTitle: {
    fontSize: theme.typography.lg.fontSize,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: theme.typography.sm.fontSize,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  offlineBanner: {
    backgroundColor: theme.colors.warning,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: theme.typography.sm.fontSize,
    fontWeight: theme.typography.medium,
  },
  toastContainer: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.success,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.md,
  },
  toastIcon: {
    marginRight: theme.spacing.sm,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: theme.typography.sm.fontSize,
    fontWeight: theme.typography.medium,
  },
});
