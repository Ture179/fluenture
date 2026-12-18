import type { resources } from './index';

// Typed translation keys: t('home.title') compiles, t('home.typo') does not.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: (typeof resources)['es'];
  }
}
