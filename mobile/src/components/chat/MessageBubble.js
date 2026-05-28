import React, { useEffect } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import theme from '../../config/theme';
import SourcesAccordion from './SourcesAccordion';

/**
 * Animated Chat message bubble wrapper.
 * User messages align right (brand primary), assistant aligns left (surface light).
 * Animates into viewport using Reanimated opacity and spring translates on mount.
 */
export default function MessageBubble({ message, onSelectSource }) {
  const { role, content, sources, timestamp } = message;
  const isUser = role === 'user';

  const opacity = useSharedValue(message.isNew ? 0 : 1);
  const translateY = useSharedValue(message.isNew ? 16 : 0);

  useEffect(() => {
    if (message.isNew) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) });
      translateY.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) });
    }
  }, [message.isNew]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    };
  });

  const formatTime = (date) => {
    if (!date) return '';
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch (_) {
      return '';
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        isUser ? styles.userContainer : styles.assistantContainer,
        animatedStyle,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
          message.isError && styles.errorBubble,
        ]}
      >
        <Text style={[styles.text, isUser ? styles.userText : styles.assistantText]}>
          {content || '...'}
        </Text>
      </View>

      <Text style={[styles.timestamp, isUser ? styles.userTimestamp : styles.assistantTimestamp]}>
        {formatTime(timestamp)}
      </Text>

      {!isUser && sources && sources.length > 0 && (
        <SourcesAccordion sources={sources} onSelectSource={onSelectSource} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.xs,
    maxWidth: '80%',
    paddingHorizontal: theme.spacing.md,
  },
  userContainer: {
    alignSelf: 'flex-end',
  },
  assistantContainer: {
    alignSelf: 'flex-start',
  },
  bubble: {
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    shadowColor: theme.colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    backgroundColor: theme.components.chatBubble.user.background,
    borderTopRightRadius: theme.components.chatBubble.user.borderTopRightRadius,
  },
  assistantBubble: {
    backgroundColor: theme.components.chatBubble.assistant.background,
    borderTopLeftRadius: theme.components.chatBubble.assistant.borderTopLeftRadius,
  },
  errorBubble: {
    backgroundColor: theme.colors.errorLight,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  text: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
  },
  userText: {
    color: theme.components.chatBubble.user.text,
  },
  assistantText: {
    color: theme.components.chatBubble.assistant.text,
  },
  timestamp: {
    fontSize: theme.typography.xs.fontSize,
    color: theme.colors.textTertiary,
    marginTop: theme.spacing.xs,
  },
  userTimestamp: {
    alignSelf: 'flex-end',
    marginRight: theme.spacing.xs,
  },
  assistantTimestamp: {
    alignSelf: 'flex-start',
    marginLeft: theme.spacing.xs,
  },
});
