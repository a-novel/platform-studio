/** Use elapsed time for activity today and the local calendar date and time for earlier days. */
export function projectTime(date: Date, now: Date, locale: string) {
  const format = formatters(locale);
  if (date.toDateString() !== now.toDateString()) return { today: false, when: format.date.format(date) };

  const minutes = Math.trunc((date.getTime() - now.getTime()) / 60_000);
  if (!minutes) return { today: true, when: format.relative.format(0, "second") };
  if (Math.abs(minutes) < 60) return { today: true, when: format.relative.format(minutes, "minute") };
  return { today: true, when: format.relative.format(Math.trunc(minutes / 60), "hour") };
}

const formats = new Map<string, { date: Intl.DateTimeFormat; relative: Intl.RelativeTimeFormat }>();

/** Share the same two formatters across all the rows in a library. */
function formatters(locale: string) {
  let format = formats.get(locale);
  if (!format) {
    format = {
      date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }),
      relative: new Intl.RelativeTimeFormat(locale, { numeric: "auto" }),
    };
    formats.set(locale, format);
  }
  return format;
}
