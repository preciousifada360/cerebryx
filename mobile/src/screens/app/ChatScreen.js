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
  withSpring,
  FadeInUp,
} from 'react-native-reanimated';
import useTheme from '../../hooks/useTheme';
import useChat from '../../hooks/useChat';
import MessageBubble from '../../components/chat/MessageBubble';
import TypingIndicator from '../../components/chat/TypingIndicator';
import ChatInput from '../../components/chat/ChatInput';
import EmptyState from '../../components/ui/EmptyState';

/**
 * Premium ChatScreen — branded header with glowing dot, animated offline banner,
 * inverted message list, streaming + sources support.
 */
export default function ChatScreen() {
  const { theme } = useTheme();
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

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Offline banner slide-in/out
  const bannerProgress = useSharedValue(0);
  useEffect(() => {
    bannerProgress.value = withSpring(isOffline ? 1 : 0, { stiffness: 200, damping: 22 });
  }, [isOffline]);

  const animatedBannerStyle = useAnimatedStyle(() => ({
    height: bannerProgress.value * 40,
    opacity: bannerProgress.value,
    overflow: 'hidden',
  }));

  useEffect(() => {
    if (route.params?.prefilledText) {
      setInputText(route.params.prefilledText);
      navigation.setParams({ prefilledText: null });
    }
  }, [route.params?.prefilledText, setInputText, navigation]);

  const shouldFocusInput = route.params?.focusInput || false;

  const handleSelectSource = (snippet) => setInputText(snippet);

  const renderItem = ({ item, index }) => {
    if (item.role === 'assistant' && item.isStreaming && !item.content) {
      return <TypingIndicator />;
    }
    return (
      <Animated.View entering={FadeInUp.delay(index < 5 ? index * 40 : 0).duration(300)}>
        <MessageBubble message={item} onSelectSource={handleSelectSource} />
      </Animated.View>
    );
  };

  const styles = makeStyles(theme);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.flex}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.glowDot} />
            <Text style={styles.headerTitle}>Cerebryx</Text>
          </View>
        </View>

        {/* Offline banner */}
        <Animated.View style={[styles.offlineBanner, animatedBannerStyle]}>
          <Feather name="wifi-off" size={14} color="#FF6B6B" style={{ marginRight: 6 }} />
          <Text style={styles.offlineText}>You're offline</Text>
        </Animated.View>

        {/* Messages */}
        <View style={styles.flex}>
          {isLoading && messages.length === 0 ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          ) : messages.length === 0 ? (
            <EmptyState
              icon="💬"
              title="Ask your brain anything"
              subtitle="Add some notes first so your brain has something to remember."
              ctaLabel="Add my first memory"
              onCta={() => navigation.navigate('Upload')}
            />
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

        {error ? (
          <View style={styles.errorBanner}>
            <Feather name="alert-circle" size={16} color="#FF6B6B" style={{ marginRight: 8 }} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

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

const makeStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    flex: {
      flex: 1,
    },
    header: {
      height: 56,
      justifyContent: 'center',
      alignItems: 'center',
      borderBottomWidth: 0.5,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    headerTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    glowDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.accent,
      marginRight: 8,
      shadowColor: theme.colors.accent,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.9,
      shadowRadius: 6,
      elevation: 6,
    },
    headerTitle: {
      fontSize: 17,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: theme.colors.textPrimary,
    },
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${theme.colors.error}15`,
      borderBottomWidth: 0.5,
      borderBottomColor: theme.colors.error,
    },
    offlineText: {
      fontSize: 12,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.error,
    },
    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    listContent: {
      paddingVertical: 12,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.errorLight,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.error,
    },
    errorText: {
      fontSize: 13,
      lineHeight: 18,
      fontFamily: theme.typography.fontFamily,
      color: theme.colors.error,
      flex: 1,
    },
  });
