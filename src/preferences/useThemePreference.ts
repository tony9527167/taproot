import { useEffect, useState } from 'preact/hooks';

import { readThemePreference, resolveTheme, saveThemePreference } from './theme';

export function useThemePreference() {
  const [themePreference, setThemePreference] = useState(readThemePreference);
  const [systemTheme, setSystemTheme] = useState(() => resolveTheme('system'));
  const theme = themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    saveThemePreference(themePreference);
  }, [themePreference]);

  useEffect(() => {
    if (themePreference !== 'system') {
      return;
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const updateTheme = () => setSystemTheme(query.matches ? 'dark' : 'light');
    updateTheme();

    query.addEventListener('change', updateTheme);

    return () => query.removeEventListener('change', updateTheme);
  }, [themePreference]);

  return { themePreference, setThemePreference, theme };
}
