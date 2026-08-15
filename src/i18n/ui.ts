import type { UiDictionary } from "./dictionary";
import { en } from "./en";
import type { Locale } from "./locales";
import { ptBR } from "./pt-BR";

const dictionaries: Record<Locale, UiDictionary> = {
  en,
  "pt-BR": ptBR,
};

export function ui(locale: Locale): UiDictionary {
  return dictionaries[locale];
}

export function pickLocalized<T>(
  value: Record<Locale, T>,
  locale: Locale,
): T {
  return value[locale];
}
