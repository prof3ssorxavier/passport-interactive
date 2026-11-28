import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { I18N, type Language, type Translations } from '@/constants/i18n';

export interface LanguageContextValue {
  readonly language: Language;
  readonly setLanguage: (lang: Language) => void;
  readonly t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLanguage = 'pt',
  children,
}: {
  readonly initialLanguage?: Language;
  readonly children: ReactNode;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: I18N[language],
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
