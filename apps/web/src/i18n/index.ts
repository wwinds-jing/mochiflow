import en from './en.json';
import vi from './vi.json';

export type UiLanguage = 'vi' | 'en';
export type I18nDictionary = typeof vi;

export const dictionaries: Record<UiLanguage, I18nDictionary> = {
  vi,
  en,
};

export function getDictionary(lang: UiLanguage): I18nDictionary {
  return dictionaries[lang];
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}
