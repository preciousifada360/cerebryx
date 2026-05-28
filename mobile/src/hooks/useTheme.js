import { useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext';

/**
 * useTheme Hook
 *
 * Exposes the active theme object (colors, typography, spacing, shadows, component tokens)
 * and isDark boolean from the central ThemeContext.
 */
export default function useTheme() {
  return useContext(ThemeContext);
}
