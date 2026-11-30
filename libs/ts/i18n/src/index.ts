/**
 * Languages for the tenant portal (architecture §5.5): English and Hindi at launch, regional languages later.
 *
 * i18next and react-i18next are run-time singletons provided by the shell. The shell calls initI18n() once;
 * every remote ships its own namespace (named after the remote, for example "mfe-compute") and the shell
 * registers it when the remote loads. Strings used by more than one app live in the "common" namespace.
 * Importing this module has no side effects, because it is compiled into every remote.
 */
import i18n, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
] as const;
export type Language = (typeof LANGUAGES)[number]['id'];

/** A namespace's strings per language. */
export type Translations = Partial<Record<Language, Record<string, unknown>>>;

export const COMMON_NS = 'common';

const common: Translations = {
  en: { organisation: 'Tenant', project: 'Project', region: 'Region', search: 'Search resources and services', welcome: 'Welcome back', signOut: 'Sign out', language: 'Language', create: 'Create', cancel: 'Cancel' },
  hi: { organisation: 'टेनेंट', project: 'प्रोजेक्ट', region: 'क्षेत्र', search: 'संसाधन और सेवाएँ खोजें', welcome: 'फिर से स्वागत है', signOut: 'साइन आउट', language: 'भाषा', create: 'बनाएँ', cancel: 'रद्द करें' },
};

/** Adds or replaces a namespace's strings. */
export function registerTranslations(ns: string, translations: Translations, instance: I18n = i18n): void {
  for (const [lng, resources] of Object.entries(translations)) {
    if (resources) instance.addResourceBundle(lng, ns, resources, true, true);
  }
}

/** Initialises the shared i18next instance. Called once, by the shell. */
export function initI18n(namespaces: Record<string, Translations> = {}): I18n {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources: {},
      lng: 'en',
      fallbackLng: 'en',
      ns: [COMMON_NS],
      defaultNS: COMMON_NS,
      interpolation: { escapeValue: false },
    });
  }
  registerTranslations(COMMON_NS, common);
  for (const [ns, translations] of Object.entries(namespaces)) registerTranslations(ns, translations);
  return i18n;
}

export { i18n };
