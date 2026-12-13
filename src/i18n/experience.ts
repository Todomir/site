import type { Locale } from "./locales";

const WEB_START_YEAR = 2018;

const numberWords: Record<Locale, readonly string[]> = {
  en: [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
    "twenty",
  ],
  "pt-BR": [
    "zero",
    "um",
    "dois",
    "três",
    "quatro",
    "cinco",
    "seis",
    "sete",
    "oito",
    "nove",
    "dez",
    "onze",
    "doze",
    "treze",
    "quatorze",
    "quinze",
    "dezesseis",
    "dezessete",
    "dezoito",
    "dezenove",
    "vinte",
  ],
};

export const yearsOnTheWeb = Math.max(
  1,
  new Date().getFullYear() - WEB_START_YEAR,
);

export function formatYears(locale: Locale, years = yearsOnTheWeb): string {
  return numberWords[locale][years] ?? String(years);
}
