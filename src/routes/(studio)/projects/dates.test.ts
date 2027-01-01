import { projectTime } from "./dates";

import { describe, expect, it } from "vitest";

const now = new Date(2026, 10, 8, 12);
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

describe("projectTime", () => {
  it.each([
    ["en", ago(10), "now"],
    ["en", ago(5 * 60), "5 minutes ago"],
    ["en", ago(3 * 3600), "3 hours ago"],
    ["en", ago(59 * 60), "59 minutes ago"],
    ["en", ago(3600), "1 hour ago"],
    ["fr", ago(5 * 60), "il y a 5 minutes"],
    ["fr", ago(3 * 3600), "il y a 3 heures"],
  ])("uses elapsed time for activity today in %s at %s", (locale, date, when) => {
    expect(projectTime(date, now, locale)).toEqual({ today: true, when });
  });

  it.each(["en", "fr"])("shows the calendar date and time across local midnight in %s", (locale) => {
    const before = new Date(2026, 10, 7, 23, 58);
    const after = new Date(2026, 10, 8, 0, 1);
    expect(projectTime(before, after, locale)).toEqual({
      today: false,
      when: before.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }),
    });
  });
});
