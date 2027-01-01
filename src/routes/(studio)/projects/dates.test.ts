import { createI18n } from "#lib/i18n/instance.js";

import { projectTime } from "./dates";

import { describe, expect, it } from "vitest";

const now = new Date(2026, 10, 8, 12);
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

describe("projectTime", () => {
  it.each([
    ["en", ago(10), "now"],
    ["en", ago(5 * 60), "5 minutes ago"],
    ["en", ago(59 * 60), "59 minutes ago"],
    ["fr", ago(5 * 60), "il y a 5 minutes"],
  ] as const)("uses elapsed time within the hour in %s at %s", (locale, date, when) => {
    expect(projectTime(date, now, createI18n(locale))).toBe(when);
  });

  it.each([
    ["en", ago(3600), "Today at"],
    ["en", ago(3 * 3600), "Today at"],
    ["fr", ago(3 * 3600), "Aujourd’hui à"],
  ] as const)("shows the local clock after an hour today in %s at %s", (locale, date, today) => {
    const time = date.toLocaleTimeString(locale, { timeStyle: "short" });
    expect(projectTime(date, now, createI18n(locale))).toBe(`${today} ${time}`);
  });

  it.each(["en", "fr"] as const)("shows only the calendar date across local midnight in %s", (locale) => {
    const before = new Date(2026, 10, 7, 23, 58);
    const after = new Date(2026, 10, 8, 0, 1);
    const i18n = createI18n(locale);
    for (const date of [before, ago(7 * 86400)]) {
      expect(projectTime(date, after, i18n)).toBe(date.toLocaleDateString(locale, { dateStyle: "medium" }));
    }
  });
});
