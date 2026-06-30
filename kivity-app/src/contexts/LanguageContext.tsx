import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import enTranslations from '../locales/en.json';
import zhTranslations from '../locales/zh.json';
import { logger } from '../utils/logger';

export type Language = 'en' | 'zh';

type TranslationDictionary = Record<string, string>;

const translations: Record<Language, TranslationDictionary> = {
  en: enTranslations as TranslationDictionary,
  zh: zhTranslations as TranslationDictionary,
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    // Get saved language from localStorage or default to English
    const saved = localStorage.getItem('kivity-language');
    return (saved as Language) || 'en';
  });

  useEffect(() => {
    // Save language preference
    localStorage.setItem('kivity-language', language);
    logger.debug('Language switched to:', language);
  }, [language]);

  const t = (key: string): string => {
    // Use the key directly as it's stored flat in the translations object
    const translation = translations[language]?.[key];
    return translation || key; // Fallback to key if translation not found
  };

  const contextValue: LanguageContextType = {
    language,
    setLanguage,
    t
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
