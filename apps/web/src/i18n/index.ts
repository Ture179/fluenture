import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import es from '../locales/es.json';

// UI language. Learning content languages are data and live in content packs, not here.
export const defaultUiLanguage = 'es';

export const resources = {
  es: { translation: es },
} as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: defaultUiLanguage,
  fallbackLng: defaultUiLanguage,
  interpolation: { escapeValue: false }, // React already escapes output.
  initAsync: false,
});

export default i18n;
