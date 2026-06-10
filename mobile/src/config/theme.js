/**
 * Cerebryx Design System — theme.js
 *
 * Source of truth for all visual decisions.
 * Every color, size, and spacing value in the app comes from this file.
 * Nothing in any screen or component should hardcode a visual value.
 *
 * Design direction: Calm, intelligent, personal.
 * Iris-violet brand (#6C5CE7) with a mint-green accent (#A8E6CF).
 * Think Notion + Linear + Arc — premium, considered, deliberate.
 */

// ─── Light Theme Colors ─────────────────────────────────────
const lightColors = {
  // Brand
  primary: '#6C5CE7',
  primaryDark: '#4E3CC7',
  primaryLight: '#EEECFD',
  accent: '#A8E6CF',

  // Backgrounds
  background: '#FAFAF8',
  surface: '#FFFFFF',
  surfaceElevated: '#F5F4F0',

  // Text
  textPrimary: '#1A1A24',
  textSecondary: '#5A5A6E',
  textTertiary: '#9A9AAE',

  // Borders
  border: '#E8E8F0',
  borderStrong: '#C8C8D8',

  // Semantic
  error: '#FF6B6B',
  errorLight: '#FFECEC',
  success: '#A8E6CF',
  successLight: '#ECFBF4',
  warning: '#B45309',
  warningLight: '#FEF3C7',
  info: '#6C5CE7',
  infoLight: '#EEECFD',

  // AI-specific
  aiBubble: '#FFFFFF',
  userBubble: '#6C5CE7',

  // Tab bar
  tabActive: '#6C5CE7',
  tabInactive: '#9A9AAE',
  tabBackground: '#FFFFFF',
};

// ─── Dark Theme Color Overrides ─────────────────────────────
const darkColorOverrides = {
  primary: '#6C5CE7',
  primaryDark: '#4E3CC7',
  primaryLight: '#1E1B33',

  background: '#0F0F12',
  surface: '#1A1A22',
  surfaceElevated: '#242430',

  textPrimary: '#EEEEF5',
  textSecondary: '#9090A8',
  textTertiary: '#606078',

  border: '#2A2A38',
  borderStrong: '#3A3A4A',

  error: '#FF6B6B',
  errorLight: '#2D1717',
  success: '#A8E6CF',
  successLight: '#152D24',
  warning: '#E67E22',
  warningLight: '#2D1F0A',
  info: '#6C5CE7',
  infoLight: '#1E1B33',

  aiBubble: '#1A1A22',
  userBubble: '#6C5CE7',

  tabActive: '#6C5CE7',
  tabInactive: '#606078',
  tabBackground: '#1A1A22',

  accent: '#A8E6CF',
};

// ─── Typography Scale ───────────────────────────────────────
const typography = {
  // Font families (loaded via expo-font in App.js)
  fontFamily: 'Inter_400Regular',
  fontFamilyMedium: 'Inter_500Medium',
  fontFamilySemiBold: 'Inter_600SemiBold',
  fontFamilyBold: 'Inter_700Bold',

  // Sizes (in points/px)
  xs: { fontSize: 11, lineHeight: 16 },
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 15, lineHeight: 22 },
  lg: { fontSize: 17, lineHeight: 24 },
  xl: { fontSize: 20, lineHeight: 28 },
  xxl: { fontSize: 24, lineHeight: 32 },
  display: { fontSize: 28, lineHeight: 36 },
  hero: { fontSize: 34, lineHeight: 42 },

  // Font weights (used as fallback when fontFamily isn't applied)
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',
  heavy: '800',
};

// ─── Spacing Scale ──────────────────────────────────────────
const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
};

// ─── Border Radius ──────────────────────────────────────────
const borderRadius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 9999, // Perfect circles and pill shapes
};

// ─── Shadows ────────────────────────────────────────────────
const shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
};

// ─── Component Tokens ───────────────────────────────────────
function buildComponentTokens(colors) {
  return {
    button: {
      primary: {
        background: colors.primary,
        text: '#FFFFFF',
        borderRadius: 14,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 52,
      },
      secondary: {
        background: 'transparent',
        text: colors.primary,
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: 14,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 52,
      },
      ghost: {
        background: 'transparent',
        text: colors.textSecondary,
        borderRadius: 14,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 52,
      },
      danger: {
        background: colors.error,
        text: '#FFFFFF',
        borderRadius: 14,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 52,
      },
      disabled: {
        opacity: 0.38,
      },
    },
    input: {
      background: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderColorFocused: colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 16,
      fontSize: typography.md.fontSize,
      color: colors.textPrimary,
      placeholderColor: colors.textTertiary,
      minHeight: 52,
    },
    chatBubble: {
      user: {
        background: colors.userBubble,
        text: '#FFFFFF',
        alignSelf: 'flex-end',
        borderRadius: 20,
        borderTopRightRadius: 4,
        maxWidth: '80%',
        padding: spacing.md,
        marginBottom: spacing.xs,
      },
      assistant: {
        background: colors.aiBubble,
        text: colors.textPrimary,
        alignSelf: 'flex-start',
        borderRadius: 20,
        borderTopLeftRadius: 4,
        maxWidth: '80%',
        padding: spacing.md,
        marginBottom: spacing.xs,
      },
    },
  };
}

// ─── Theme Exports ──────────────────────────────────────────

export const lightTheme = {
  colors: lightColors,
  typography,
  spacing,
  borderRadius,
  shadows,
  components: buildComponentTokens(lightColors),
  isDark: false,
};

export const darkTheme = {
  colors: { ...lightColors, ...darkColorOverrides },
  typography,
  spacing,
  borderRadius,
  shadows: {
    sm: { ...shadows.sm, shadowOpacity: 0.2 },
    md: { ...shadows.md, shadowOpacity: 0.25 },
    lg: { ...shadows.lg, shadowOpacity: 0.3 },
  },
  components: buildComponentTokens({ ...lightColors, ...darkColorOverrides }),
  isDark: true,
};

// Default export
export default lightTheme;
