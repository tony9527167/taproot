import { readFiatDecimals, saveFiatDecimals } from '../preferences/fiatDecimals';
import { readDateFormat, saveDateFormat } from '../preferences/dateFormat';
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';

import { messages, readLanguagePreference, resolveLanguage, saveLanguagePreference } from './i18n';

function useLanguagePreference() {
  const [showFiatDecimals, setShowFiatDecimals] = useState(readFiatDecimals);
  useEffect(() => saveFiatDecimals(showFiatDecimals), [showFiatDecimals]);
  const [dateFormat, setDateFormat] = useState(readDateFormat);
  useEffect(() => saveDateFormat(dateFormat), [dateFormat]);
  const [languagePreference, setLanguagePreference] = useState(readLanguagePreference);
  const [browserLanguage, setBrowserLanguage] = useState(() => resolveLanguage('system'));
  const language = languagePreference === 'system' ? browserLanguage : languagePreference;

  useEffect(() => {
    saveLanguagePreference(languagePreference);
  }, [languagePreference]);

  useEffect(() => {
    if (languagePreference !== 'system') {
      return;
    }

    const updateLanguage = () => setBrowserLanguage(resolveLanguage('system'));
    updateLanguage();
    window.addEventListener('languagechange', updateLanguage);
    return () => window.removeEventListener('languagechange', updateLanguage);
  }, [languagePreference]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return { showFiatDecimals, setShowFiatDecimals, dateFormat, setDateFormat, languagePreference, setLanguagePreference, language, t: messages[language] };
}

const LanguageContext = createContext<ReturnType<typeof useLanguagePreference> | undefined>(undefined);

export function LanguageProvider({ children }: { children: ComponentChildren }) {
  const value = useLanguagePreference();
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return value;
}
