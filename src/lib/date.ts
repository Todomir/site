const formatter = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
});

/** Parse `YYYY`, `YYYY-MM`, or `YYYY-MM-DD` as a local calendar date. */
export function parseContentDate(value: string | Date): Date {
  if (value instanceof Date) return value;

  const [year, month = "1", day = "1"] = value.split("-");
  return new Date(Number(year), Number(month) - 1, Number(day));
}

export function formatDate(value: string | Date): string {
  return formatter.format(parseContentDate(value));
}

export function formatDateRange(
  start: string | Date,
  end?: string | Date,
): string {
  const from = formatDate(start);
  if (end == null || end === "") return `${from} – Present`;
  return `${from} – ${formatDate(end)}`;
}

/** Newest first. */
export function compareContentDates(
  a: string | Date,
  b: string | Date,
): number {
  return parseContentDate(b).getTime() - parseContentDate(a).getTime();
}
