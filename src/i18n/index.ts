import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { Preferences } from '@capacitor/preferences';
import { isAndroidApp } from '../lib/platform';

export const LANGUAGES = [
  { code: 'es', label: 'Español', locale: 'es-MX' },
  { code: 'en', label: 'English', locale: 'en-US' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

const STORAGE_KEY = 'mincome.language';
const DEFAULT_LANGUAGE: Language = 'es';

/*
 * Cada pantalla tiene su propio archivo por idioma: locales/<idioma>/<namespace>.json.
 * Se cargan todos automáticamente; el namespace es el nombre del archivo.
 */
const files = import.meta.glob('./locales/*/*.json', { eager: true, import: 'default' }) as Record<
  string,
  Record<string, unknown>
>;
const resources: Record<string, Record<string, Record<string, unknown>>> = {};
for (const [path, json] of Object.entries(files)) {
  const match = path.match(/\.\/locales\/([^/]+)\/([^/]+)\.json$/);
  if (!match) continue;
  const [, language, namespace] = match;
  (resources[language] ??= {})[namespace] = json;
}

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  returnNull: false,
});

const isLanguage = (value: unknown): value is Language => LANGUAGES.some((l) => l.code === value);

function apply(language: Language) {
  document.documentElement.lang = language;
  return i18n.changeLanguage(language);
}

/** Idioma activo. */
export function getLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
}

/** Código para Intl (fechas, números): 'es-MX' o 'en-US'. */
export function getLocale(): string {
  return LANGUAGES.find((l) => l.code === getLanguage())?.locale ?? 'es-MX';
}

/** Cambia el idioma y lo guarda. Solo la app de Android deja elegirlo. */
export async function setLanguage(language: Language): Promise<void> {
  if (!isAndroidApp()) return;
  await apply(language);
  await Preferences.set({ key: STORAGE_KEY, value: language });
}

/** Al arrancar: en Android recupera el idioma elegido; en la web siempre es español. */
export async function loadSavedLanguage(): Promise<void> {
  if (!isAndroidApp()) return;
  try {
    const { value } = await Preferences.get({ key: STORAGE_KEY });
    if (isLanguage(value)) await apply(value);
  } catch {
    // Sin preferencia guardada: se queda en español.
  }
}

export default i18n;
