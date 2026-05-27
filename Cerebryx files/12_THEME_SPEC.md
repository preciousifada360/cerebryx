# Theme & Design System — Cerebryx

> This is the source of truth for all visual decisions.
> Every color, size, and spacing value in the app comes from theme.js.
> Nothing in any screen or component file should hardcode a visual value.

---

## Design Direction

**Vibe:** Calm, intelligent, personal. Think Notion meets Arc browser.
**NOT:** Generic tech blue, aggressive gradients, playful/cartoon, corporate grey.

**Target feeling:** When someone opens this app, it should feel like opening a trusted notebook — quiet, focused, yours.

---

## Color Palette

### Light Theme

```javascript
// theme.js — light theme colors
colors: {
  // Brand
  primary: '#2D3A8C',         // Deep indigo — the main action color
  primaryDark: '#1E2861',     // Pressed/active state of primary
  primaryLight: '#E8EAFE',    // Very light primary for backgrounds
  accent: '#C47D2B',          // Warm amber — used sparingly for highlights

  // Backgrounds
  background: '#FAFAF8',      // Main screen background (warm off-white, not pure white)
  surface: '#FFFFFF',         // Cards, inputs, components
  surfaceElevated: '#F5F4F0', // Slightly elevated — modals, sheets

  // Text
  textPrimary: '#1A1A24',     // Main body text (near black, not pure black)
  textSecondary: '#5A5A6E',   // Secondary labels, metadata
  textTertiary: '#9A9AAE',    // Placeholders, timestamps, disabled

  // Borders
  border: '#E8E8F0',          // Subtle borders, dividers
  borderStrong: '#C8C8D8',    // More visible borders when needed

  // Semantic
  error: '#C0392B',           // Errors, danger actions
  errorLight: '#FEECEB',      // Error background tint
  success: '#1E7E34',         // Success states
  successLight: '#EBF7EE',    // Success background tint
  warning: '#B45309',         // Warnings
  warningLight: '#FEF3C7',    // Warning background tint
  info: '#0C447C',            // Informational
  infoLight: '#E6F1FB',       // Info background tint

  // AI-specific
  aiBubble: '#F0F0F8',        // AI message bubble background
  userBubble: '#2D3A8C',      // User message bubble (primary)

  // Tab bar
  tabActive: '#2D3A8C',
  tabInactive: '#9A9AAE',
  tabBackground: '#FFFFFF',
}
```

### Dark Theme

```javascript
// theme.js — dark theme overrides
darkColors: {
  primary: '#5B6FD4',         // Lightened for dark bg visibility
  primaryDark: '#4558C0',
  primaryLight: '#1E2348',

  background: '#0F0F12',      // Deep near-black (NOT pure #000000)
  surface: '#1A1A22',         // Cards on dark bg
  surfaceElevated: '#242430', // Modals on dark bg

  textPrimary: '#EEEEF5',     // Light text on dark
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
  userBubble: '#2D3A8C',      // Same as light — recognisable brand color

  tabActive: '#5B6FD4',
  tabInactive: '#606078',
  tabBackground: '#1A1A22',

  // Keep accent the same — it's warm and works on dark
  accent: '#C47D2B',
}
```

---

## Typography Scale

```javascript
typography: {
  // Sizes (in points/px)
  xs:      { fontSize: 11, lineHeight: 16 },
  sm:      { fontSize: 13, lineHeight: 18 },
  md:      { fontSize: 15, lineHeight: 22 },
  lg:      { fontSize: 17, lineHeight: 24 },
  xl:      { fontSize: 20, lineHeight: 28 },
  xxl:     { fontSize: 24, lineHeight: 32 },
  display: { fontSize: 28, lineHeight: 36 },
  hero:    { fontSize: 34, lineHeight: 42 },

  // Font weights
  regular: '400',
  medium:  '500',
  semiBold: '600',
  bold:    '700',

  // Font family (React Native uses system fonts by default)
  // For iOS: San Francisco (system default — do not override)
  // For Android: Roboto (system default — do not override)
  // Using system fonts ensures native feel and no bundle size increase
}
```

### Typography Usage Guide

| Use case | Size | Weight |
|----------|------|--------|
| Screen title (large) | display | bold |
| Screen title (normal) | xl | semiBold |
| Section header | lg | semiBold |
| Body text | md | regular |
| Chat bubble text | md | regular |
| Labels | sm | medium |
| Timestamps, metadata | xs | regular |
| Captions | xs | regular |
| Buttons | md | semiBold |
| Tab labels | xs | medium |

---

## Spacing Scale

```javascript
spacing: {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  xxl:  32,
  xxxl: 48,
  huge: 64,
}
```

### Spacing Usage Guide

| Context | Spacing |
|---------|---------|
| Padding inside card | lg (16) |
| Gap between list items | sm (8) |
| Screen horizontal padding | lg (16) |
| Section gap | xl (24) or xxl (32) |
| Button vertical padding | md (12) |
| Button horizontal padding | xl (24) |
| Icon to text gap | sm (8) |
| Between label and input | xs (4) |
| Tab bar height | 56px |
| Min touch target | 44px |

---

## Border Radius

```javascript
borderRadius: {
  sm:   6,
  md:   10,
  lg:   16,
  xl:   24,
  full: 9999,  // Perfect circles and pill shapes
}
```

### Border Radius Usage Guide

| Element | Radius |
|---------|--------|
| Buttons | md (10) |
| Input fields | md (10) |
| Cards | lg (16) |
| Chat bubbles | lg (16) |
| Badges / pills | full (9999) |
| Bottom sheet | xl (24) top corners only |
| Modal | lg (16) |
| Toast | md (10) |

---

## Shadows

```javascript
// React Native shadow props
shadows: {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,   // Android
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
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
}
```

### Shadow Usage Guide

| Element | Shadow |
|---------|--------|
| Memory cards | sm |
| Chat bubbles | sm |
| Tab bar | sm (top shadow) |
| Modals | lg |
| Bottom sheets | lg |
| Floating buttons | md |

**Dark mode note:** Reduce shadowOpacity by ~50% in dark mode — shadows are barely visible on dark backgrounds and can look heavy.

---

## Component Tokens

### Button

```javascript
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
    // same other values as primary
  },
  ghost: {
    background: 'transparent',
    text: colors.textSecondary,
    // no border
  },
  danger: {
    background: colors.error,
    text: '#FFFFFF',
  },
  disabled: {
    opacity: 0.4,
  },
}
```

### Text Input

```javascript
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
}
```

### Chat Bubble

```javascript
chatBubble: {
  user: {
    background: colors.userBubble,
    text: '#FFFFFF',
    alignSelf: 'flex-end',
    borderRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.sm,  // Flat corner on user side
    maxWidth: '80%',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  assistant: {
    background: colors.aiBubble,
    text: colors.textPrimary,
    alignSelf: 'flex-start',
    borderRadius: borderRadius.lg,
    borderTopLeftRadius: borderRadius.sm,   // Flat corner on AI side
    maxWidth: '80%',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
}
```

---

## Complete theme.js Export Structure

```javascript
const lightColors = { /* all light colors */ };
const darkColors = { /* all dark overrides */ };

const typography = { /* all type tokens */ };
const spacing = { /* all spacing tokens */ };
const borderRadius = { /* all radius tokens */ };
const shadows = { /* all shadow tokens */ };

export const lightTheme = {
  colors: lightColors,
  typography,
  spacing,
  borderRadius,
  shadows,
  isDark: false,
};

export const darkTheme = {
  colors: { ...lightColors, ...darkColors },
  typography,
  spacing,
  borderRadius,
  shadows,
  isDark: true,
};

// Default export
export default lightTheme;
```

---

## Using the Theme in Components

```javascript
// In any component:
import { useTheme } from '../hooks/useTheme';

const MyComponent = () => {
  const { theme } = useTheme();

  return (
    <View style={{
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.lg,
      ...theme.shadows.sm,
    }}>
      <Text style={{
        fontSize: theme.typography.md.fontSize,
        lineHeight: theme.typography.md.lineHeight,
        color: theme.colors.textPrimary,
        fontWeight: theme.typography.semiBold,
      }}>
        Hello
      </Text>
    </View>
  );
};
```

**Never do this:**
```javascript
// ❌ Wrong — hardcoded value
backgroundColor: '#FFFFFF'
color: '#333333'
fontSize: 15
padding: 16

// ✅ Correct — from theme
backgroundColor: theme.colors.surface
color: theme.colors.textPrimary
fontSize: theme.typography.md.fontSize
padding: theme.spacing.lg
```
