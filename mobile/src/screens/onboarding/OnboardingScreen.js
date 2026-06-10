import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  useWindowDimensions,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  FadeIn,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import useTheme from '../../hooks/useTheme';

const SLIDES = [
  {
    id: '1',
    title: 'Meet Cerebryx',
    subtitle: 'Everything you think, say, or discover — remembered forever.',
    icon: 'cpu',
    iconColor: '#6C5CE7',
  },
  {
    id: '2',
    title: 'Just ask',
    subtitle: 'Search your memory using natural language. No folders, no tags.',
    icon: 'message-circle',
    iconColor: '#A8E6CF',
  },
  {
    id: '3',
    title: 'Start small',
    subtitle: 'Paste a few notes to get started. Your brain grows with you.',
    icon: 'zap',
    iconColor: '#F8B739',
  },
];

export default function OnboardingScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      const nextIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    } else {
      navigation.navigate('Login');
    }
  };

  const handleSkip = () => {
    navigation.navigate('Login');
  };

  const onScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    if (index !== currentIndex && index >= 0 && index < SLIDES.length) {
      setCurrentIndex(index);
    }
  };

  const renderSlide = ({ item, index }) => {
    return (
      <View style={[styles.slide, { width }]}>
        {/* Animated icon container */}
        <Animated.View
          entering={FadeIn.delay(100).duration(400).springify()}
          style={[styles.iconContainer, { backgroundColor: theme.colors.surface }]}
        >
          <View style={[styles.iconCircle, { backgroundColor: `${item.iconColor}18` }]}>
            <Feather name={item.icon} size={32} color={item.iconColor} />
          </View>
        </Animated.View>

        {/* Animated title */}
        <Animated.Text
          entering={FadeIn.delay(200).duration(400)}
          style={[styles.slideTitle, { color: theme.colors.textPrimary, fontFamily: theme.typography.fontFamilyBold }]}
        >
          {item.title}
        </Animated.Text>

        {/* Animated subtitle */}
        <Animated.Text
          entering={FadeIn.delay(350).duration(400)}
          style={[styles.slideSubtitle, { color: theme.colors.textSecondary, fontFamily: theme.typography.fontFamily }]}
        >
          {item.subtitle}
        </Animated.Text>
      </View>
    );
  };

  const s = makeStyles(theme);

  return (
    <SafeAreaView style={[s.safeArea]}>
      {/* Top Header / Skip Link */}
      <View style={s.topHeader}>
        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={s.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
      </View>

      {/* Swipeable Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={false}
        style={styles.slidesList}
      />

      {/* Dot Indicators & Next Action Block */}
      <View style={s.footerBlock}>
        {/* Pagination Dots */}
        <View style={styles.paginationContainer}>
          {SLIDES.map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                index === currentIndex ? s.dotActive : s.dotInactive,
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={s.actionButton}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={s.actionButtonText}>
            {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// Static styles that don't depend on theme
const styles = StyleSheet.create({
  slidesList: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 24,
    lineHeight: 32,
    textAlign: 'center',
    marginBottom: 12,
  },
  slideSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  paginationContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 9999,
    marginHorizontal: 4,
  },
});

// Dynamic styles that respond to theme changes (dark mode)
const makeStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    topHeader: {
      height: 48,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    skipText: {
      fontSize: theme.typography.md.fontSize,
      lineHeight: theme.typography.md.lineHeight,
      fontFamily: theme.typography.fontFamilyMedium,
      color: theme.colors.textSecondary,
    },
    footerBlock: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xxl,
      alignItems: 'center',
    },
    dotActive: {
      width: 24,
      backgroundColor: theme.colors.primary,
    },
    dotInactive: {
      width: 8,
      backgroundColor: theme.colors.borderStrong,
    },
    actionButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 14,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      minHeight: 52,
      width: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      ...theme.shadows.sm,
    },
    actionButtonText: {
      fontSize: theme.typography.md.fontSize,
      fontFamily: theme.typography.fontFamilySemiBold,
      color: '#FFFFFF',
    },
  });
