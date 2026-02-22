import React, { createContext, useContext, useState } from 'react';
import * as Localization from 'expo-localization';
import { I18n } from 'i18n-js';
import { translations } from '@/constants/translations';

type LanguageContextType = {
  locale: string;
  t: (key: string) => string;
  setLocale: (locale: string) => void;
};

const defaultLocale = Localization.getLocales()[0]?.languageCode || 'en';

const i18n = new I18n(translations);
i18n.locale = defaultLocale;
i18n.enableFallback = true;

const LanguageContext = createContext<LanguageContextType>({
  locale: defaultLocale,
  t: (key: string) => key,
  setLocale: () => { },
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState(defaultLocale);

  const value = {
    locale: locale || defaultLocale,
    t: (key: string) => i18n.t(key),
    setLocale: (newLocale: string) => {
      if (newLocale && typeof newLocale === 'string') {
        i18n.locale = newLocale;
        setLocale(newLocale);
      }
    },
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};