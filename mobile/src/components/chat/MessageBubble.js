import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import useTheme from '../../hooks/useTheme';
import SourcesAccordion from './SourcesAccordion';

const SCREEN_WIDTH = Dimensions.get('window').width;

/**
 * Premium chat message bubble.
 * User: violet gradient bubble, right aligned, sharp top-right corner.
 * AI: surface bubble with "C" avatar, left aligned, sharp top-left corner.
 * Mount entrance animation + optional streaming cursor.
 */
export default function MessageBubble({ message, onSelectSource }) {
  const { theme } = useTheme();
  const { role, content, sources, timestamp, isStreaming } = message;
  const isUser = role === 'user';

  const opacity = useSharedValue(message.isNew ? 0 : 1);
  const translateY = useSharedValue(message.isNew ? 16 : 0);

  useEffect(() => {
    if (message.isNew) {
      opacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
      translateY.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
    }
  }, [message.isNew]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  // Blinking streaming cursor
  const cursorOpacity = useSharedValue(1);
  useEffect(() => {
    if (isStreaming) {
      cursorOpacity.value = withRepeat(withTiming(0, { duration: 530 }), -1, true);
    } else {
      // Cancel the running withRepeat before reassigning — otherwise the
      // loop continues in the background even after isStreaming becomes false.
      cancelAnimation(cursorOpacity);
      cursorOpacity.value = withTiming(1, { duration: 100 });
    }
  }, [isStreaming]);

  const cursorStyle = useAnimatedStyle(() => ({ opacity: cursorOpacity.value }));

  const formatTime = (date) => {
    if (!date) return '';
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch (_) {
      return '';
    }
  };

  const styles = makeStyles(theme);

  return (
    <Animated.View style={[styles.row, isUser ? styles.rowUser : styles.rowAI, containerStyle]}>
      {!isUser && (
        <View
          style={styles.avatar}
          accessible={true}
          accessibilityLabel="Cerebryx AI"
          accessibilityRole="image"
        >
          <Text style={styles.avatarText} accessible={false}>C</Text>
        </View>
      )}

      <View style={styles.bubbleColumn}>
        {isUser ? (
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.bubble, styles.userBubble]}
          >
            <Text style={[styles.text, styles.userText]}>{content || ''}</Text>
          </LinearGradient>
        ) : (
          <View style={[styles.bubble, styles.aiBubble, message.isError && styles.errorBubble]}>
            <Text style={styles.aiTextRow}>
              <Text style={[styles.text, styles.aiText]}>{content || ''}</Text>
            </Text>
            {isStreaming ? <Animated.View style={[styles.cursor, cursorStyle]} /> : null}
          </View>
        )}

        <Text style={[styles.timestamp, isUser ? styles.tsUser : styles.tsAI]}>
          {formatTime(timestamp)}
        </Text>

        {!isUser && sources && sources.length > 0 && (
          <SourcesAccordion sources={sources} onSelectSource={onSelectSource} />
        )}
      </View>
    </Animated.View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      marginBottom: 4,
      marginHorizontal: 16,
      maxWidth: SCREEN_WIDTH * 0.86,
    },
    rowUser: {
      alignSelf: 'flex-end',
      justifyContent: 'flex-end',
    },
    rowAI: {
      alignSelf: 'flex-start',
    },
    bubbleColumn: {
      flexShrink: 1,
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 8,
      marginTop: 2,
    },
    avatarText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    bubble: {
      maxWidth: SCREEN_WIDTH * 0.8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 20,
    },
    userBubble: {
      borderTopRightRadius: 4,
      alignSelf: 'flex-end',
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    aiBubble: {
      backgroundColor: theme.colors.surface,
      borderWidth: 0.5,
      borderColor: theme.colors.border,
      borderTopLeftRadius: 4,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'flex-end',
    },
    errorBubble: {
      backgroundColor: theme.colors.errorLight,
      borderColor: '#FF6B6B',
    },
    text: {
      fontSize: 15,
      lineHeight: 22,
    },
    userText: {
      color: '#FFFFFF',
    },
    aiText: {
      color: theme.colors.textPrimary,
    },
    aiTextRow: {
      flexShrink: 1,
    },
    cursor: {
      width: 2,
      height: 16,
      backgroundColor: theme.colors.primary,
      marginLeft: 2,
      marginBottom: 2,
    },
    timestamp: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.textTertiary,
      marginTop: 2,
    },
    tsUser: {
      alignSelf: 'flex-end',
    },
    tsAI: {
      alignSelf: 'flex-start',
    },
  });
