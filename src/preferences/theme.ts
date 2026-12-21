const KEY_THEME_PREFERENCE = 'taproot.theme';

export type Theme = 'light' | 'dark';
export type ThemePreference = 'system' | Theme;

export function readThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(KEY_THEME_PREFERENCE);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function saveThemePreference(theme: ThemePreference) {
  try {
    localStorage.setItem(KEY_THEME_PREFERENCE, theme);
  } catch {
    // Keep the in-memory preference when storage is unavailable.
  }
}

export function resolveTheme(preference: ThemePreference): Theme {
  if (preference !== 'system') {
    return preference;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
