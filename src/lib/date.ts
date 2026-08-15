import type { Locale } from "../i18n";

const monthYear: Intl.DateTimeFormatOptions = {
  month: "short",
  year: "numeric",
};

const fullDate: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

/** Parse `YYYY`, `YYYY-MM`, or `YYYY-MM-DD` as a local calendar date. */
export function parseContentDate(value: string | Date): Date {
  if (value instanceof Date) return value;

  const [year, month = "1", day = "1"] = value.split("-");
  return new Date(Number(year), Number(month) - 1, Number(day));
}

export function formatDate(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, monthYear).format(
    parseContentDate(value),
  );
}

export function formatFullDate(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, fullDate).format(
    parseContentDate(value),
  );
}

/** For the `datetime` attribute of `<time>`. */
export function toISODate(value: string | Date): string {
  const date = parseContentDate(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDateRange(
  start: string | Date,
  locale: Locale,
  present: string,
  end?: string | Date,
): string {
  const from = formatDate(start, locale);
  if (end == null || end === "") return `${from} – ${present}`;
  return `${from} – ${formatDate(end, locale)}`;
}

/** Newest first. */
export function compareContentDates(
  a: string | Date,
  b: string | Date,
): number {
  return parseContentDate(b).getTime() - parseContentDate(a).getTime();
}
