import { Platform } from 'react-native';
import type { UiLanguage } from '@/types';

const SUPPORTED = new Set<UiLanguage>([
  'en',
  'it',
  'fr',
  'de',
  'es',
  'pt',
  'ru',
  'ar',
  'ca',
  'sq',
  'sl',
  'lt',
]);

function normalizeLang(raw: string | null | undefined): UiLanguage | null {
  if (!raw) return null;
  const primary = raw.toLowerCase().replace('_', '-').split('-')[0]?.trim();
  if (primary && SUPPORTED.has(primary as UiLanguage)) {
    return primary as UiLanguage;
  }
  return null;
}

/** Browser / WebView preferred languages (works even when expo-localization returns []). */
function languagesFromNavigator(): string[] {
  try {
    if (typeof navigator === 'undefined') return [];
    const list = navigator.languages?.length
      ? [...navigator.languages]
      : navigator.language
        ? [navigator.language]
        : [];
    return list.filter(Boolean);
  } catch {
    return [];
  }
}

function languagesFromExpo(): string[] {
  try {
    // Dynamic require so a broken native module never blocks web
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getLocales } = require('expo-localization') as {
      getLocales: () => Array<{ languageCode?: string | null; languageTag?: string }>;
    };
    const locales = getLocales?.() ?? [];
    const out: string[] = [];
    for (const locale of locales) {
      if (locale.languageTag) out.push(locale.languageTag);
      if (locale.languageCode) out.push(locale.languageCode);
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Map the device / browser preferred language to a Safe Bite UI language.
 * On web, prefer `navigator.languages` (phone browser language list).
 * Falls back to English when unsupported.
 */
export function getDeviceUiLanguage(fallback: UiLanguage = 'en'): UiLanguage {
  const candidates =
    Platform.OS === 'web'
      ? [...languagesFromNavigator(), ...languagesFromExpo()]
      : [...languagesFromExpo(), ...languagesFromNavigator()];

  for (const raw of candidates) {
    const hit = normalizeLang(raw);
    if (hit) return hit;
  }
  return fallback;
}
