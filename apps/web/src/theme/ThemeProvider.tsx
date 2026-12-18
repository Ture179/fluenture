import type { ReactNode } from 'react';

import { ThemeContext } from './themeContext';
import { useTheme } from './useTheme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const value = useTheme();
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
