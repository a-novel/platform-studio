import type { i18n } from "i18next";

/** Use elapsed minutes for the first hour, a clock time for the rest of today and a date for earlier days. */
export function projectTime(date: Date, now: Date, { language, t }: i18n): string {
  const format = formatters(language);
  if (date.toDateString() !== now.toDateString()) return format.date.format(date);

  const minutes = Math.trunc((date.getTime() - now.getTime()) / 60_000);
  if (!minutes) return format.relative.format(0, "second");
  if (Math.abs(minutes) < 60) return format.relative.format(minutes, "minute");
  return t("projects.row.today", { when: format.time.format(date) });
}

const formats = new Map<
  string,
  { date: Intl.DateTimeFormat; time: Intl.DateTimeFormat; relative: Intl.RelativeTimeFormat }
>();

/** Share the formatters across all the rows in a library. */
function formatters(locale: string) {
  let format = formats.get(locale);
  if (!format) {
    format = {
      date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }),
      time: new Intl.DateTimeFormat(locale, { timeStyle: "short" }),
      relative: new Intl.RelativeTimeFormat(locale, { numeric: "auto" }),
    };
    formats.set(locale, format);
  }
  return format;
}
