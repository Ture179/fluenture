import { useContext } from 'react';

import { ThemeContext, type ThemeContextValue } from './themeContext';

export function useThemeContext(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useThemeContext must be used inside <ThemeProvider>');
  return value;
}
