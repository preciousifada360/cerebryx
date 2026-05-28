import React, { createContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { lightTheme, darkTheme } from '../config/theme';

export const ThemeContext = createContext({
  theme: lightTheme,
  isDark: false,
});

/**
 * ThemeProvider
 *
 * App-wide theme context provider.
 * Listens to system color scheme adjustments (light/dark mode) and exposes the
 * matched theme token configurations from theme.js dynamically.
 */
export function ThemeProvider({ children }) {
  const colorScheme = useColorScheme();
  
  // Choose theme based on system color scheme on initialization
  const [isDark, setIsDark] = useState(colorScheme === 'dark');

  // Keep state in sync with system color scheme transitions
  useEffect(() => {
    setIsDark(colorScheme === 'dark');
  }, [colorScheme]);

  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}
