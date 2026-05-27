/**
 * Cerebryx Design System — theme.js
 *
 * Source of truth for all visual decisions.
 * Every color, size, and spacing value in the app comes from this file.
 * Nothing in any screen or component should hardcode a visual value.
 *
 * Design direction: Calm, intelligent, personal.
 * Think Notion meets Arc browser — NOT generic tech blue.
 */

// ─── Light Theme Colors ─────────────────────────────────────
const lightColors = {
  // Brand
  primary: '#2D3A8C',
  primaryDark: '#1E2861',
  primaryLight: '#E8EAFE',
  accent: '#C47D2B',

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
  error: '#C0392B',
  errorLight: '#FEECEB',
  success: '#1E7E34',
  successLight: '#EBF7EE',
  warning: '#B45309',
  warningLight: '#FEF3C7',
  info: '#0C447C',
  infoLight: '#E6F1FB',

  // AI-specific
  aiBubble: '#F0F0F8',
  userBubble: '#2D3A8C',

  // Tab bar
  tabActive: '#2D3A8C',
  tabInactive: '#9A9AAE',
  tabBackground: '#FFFFFF',
};

// ─── Dark Theme Color Overrides ─────────────────────────────
const darkColorOverrides = {
  primary: '#5B6FD4',
  primaryDark: '#4558C0',
  primaryLight: '#1E2348',

  background: '#0F0F12',
  surface: '#1A1A22',
  surfaceElevated: '#242430',

  textPrimary: '#EEEEF5',
  textSecondary: '#9090A8',
  textTertiary: '#606078',

  border: '#2A2A38',
  borderStrong: '#3A3A50',

  error: '#E74C3C',
  errorLight: '#2D1515',
  success: '#27AE60',
  successLight: '#152D1E',
  warning: '#E67E22',
  warningLight: '#2D1F0A',
  info: '#3498DB',
  infoLight: '#0F2035',

  aiBubble: '#1E1E2A',
  userBubble: '#2D3A8C', // Same as light — recognisable brand color

  tabActive: '#5B6FD4',
  tabInactive: '#606078',
  tabBackground: '#1A1A22',

  // Keep accent the same — warm and works on dark
  accent: '#C47D2B',
};

// ─── Typography Scale ───────────────────────────────────────
const typography = {
  // Sizes (in points/px)
  xs: { fontSize: 11, lineHeight: 16 },
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 15, lineHeight: 22 },
  lg: { fontSize: 17, lineHeight: 24 },
  xl: { fontSize: 20, lineHeight: 28 },
  xxl: { fontSize: 24, lineHeight: 32 },
  display: { fontSize: 28, lineHeight: 36 },
  hero: { fontSize: 34, lineHeight: 42 },

  // Font weights
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',

  // Font family — using system fonts for native feel
  // iOS: San Francisco (system default — do not override)
  // Android: Roboto (system default — do not override)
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
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 48,
      },
      secondary: {
        background: 'transparent',
        text: colors.primary,
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 48,
      },
      ghost: {
        background: 'transparent',
        text: colors.textSecondary,
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 48,
      },
      danger: {
        background: colors.error,
        text: '#FFFFFF',
        borderRadius: borderRadius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        fontSize: typography.md.fontSize,
        fontWeight: typography.semiBold,
        minHeight: 48,
      },
      disabled: {
        opacity: 0.4,
      },
    },
    input: {
      background: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderColorFocused: colors.primary,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      fontSize: typography.md.fontSize,
      color: colors.textPrimary,
      placeholderColor: colors.textTertiary,
      minHeight: 48,
    },
    chatBubble: {
      user: {
        background: colors.userBubble,
        text: '#FFFFFF',
        alignSelf: 'flex-end',
        borderRadius: borderRadius.lg,
        borderTopRightRadius: borderRadius.sm,
        maxWidth: '80%',
        padding: spacing.md,
        marginBottom: spacing.sm,
      },
      assistant: {
        background: colors.aiBubble,
        text: colors.textPrimary,
        alignSelf: 'flex-start',
        borderRadius: borderRadius.lg,
        borderTopLeftRadius: borderRadius.sm,
        maxWidth: '80%',
        padding: spacing.md,
        marginBottom: spacing.sm,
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
    // Reduce shadow opacity in dark mode
    sm: { ...shadows.sm, shadowOpacity: 0.03 },
    md: { ...shadows.md, shadowOpacity: 0.05 },
    lg: { ...shadows.lg, shadowOpacity: 0.08 },
  },
  components: buildComponentTokens({ ...lightColors, ...darkColorOverrides }),
  isDark: true,
};

// Default export
export default lightTheme;
