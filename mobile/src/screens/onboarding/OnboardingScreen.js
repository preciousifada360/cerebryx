import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  useWindowDimensions,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import theme from '../../config/theme'; // calm, premium visual tokens

const SLIDES = [
  {
    id: '1',
    title: 'Meet Cerebryx',
    subtitle: 'Everything you think, say, or discover — remembered forever.',
    icon: '🧠',
  },
  {
    id: '2',
    title: 'Just ask',
    subtitle: 'Search your memory using natural language. No folders, no tags.',
    icon: '💬',
  },
  {
    id: '3',
    title: 'Start small',
    subtitle: 'Paste a few notes to get started. Your brain grows with you.',
    icon: '✨',
  },
];

export default function OnboardingScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      const nextIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    } else {
      navigation.navigate('SeedBrain');
    }
  };

  const handleSkip = () => {
    navigation.navigate('SeedBrain');
  };

  const onScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    if (index !== currentIndex && index >= 0 && index < SLIDES.length) {
      setCurrentIndex(index);
    }
  };

  const renderSlide = ({ item }) => {
    return (
      <View style={[styles.slide, { width }]}>
        <View style={styles.iconContainer}>
          <Text style={styles.slideIcon}>{item.icon}</Text>
        </View>
        <Text style={styles.slideTitle}>{item.title}</Text>
        <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header / Skip Link */}
      <View style={styles.topHeader}>
        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View /> // keeps alignment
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
      <View style={styles.footerBlock}>
        {/* Pagination Dots */}
        <View style={styles.paginationContainer}>
          {SLIDES.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === currentIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.actionButtonText}>
            {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: theme.typography.medium,
    color: theme.colors.textSecondary,
  },
  slidesList: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xxl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
    ...theme.shadows.sm,
  },
  slideIcon: {
    fontSize: 54,
  },
  slideTitle: {
    fontSize: theme.typography.xxl.fontSize,
    lineHeight: theme.typography.xxl.lineHeight,
    fontWeight: theme.typography.bold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  slideSubtitle: {
    fontSize: theme.typography.md.fontSize,
    lineHeight: theme.typography.md.lineHeight,
    fontWeight: theme.typography.regular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  footerBlock: {
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
    alignItems: 'center',
  },
  paginationContainer: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xl,
  },
  dot: {
    height: 8,
    borderRadius: theme.borderRadius.full,
    marginHorizontal: 4,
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
    backgroundColor: theme.components.button.primary.background,
    borderRadius: theme.components.button.primary.borderRadius,
    paddingVertical: theme.components.button.primary.paddingVertical,
    paddingHorizontal: theme.components.button.primary.paddingHorizontal,
    minHeight: theme.components.button.primary.minHeight,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  actionButtonText: {
    fontSize: theme.components.button.primary.fontSize,
    fontWeight: theme.components.button.primary.fontWeight,
    color: theme.components.button.primary.text,
  },
});
