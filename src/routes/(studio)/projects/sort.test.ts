import type { ProjectRow } from "./controller.svelte";
import { cartographer, harbor, notebooks, projects, salt } from "./projects.fixture";
import { DEFAULT_PROJECT_SORT, type ProjectSort, parseProjectSort, sortProjects } from "./sort";

import { describe, expect, it } from "vitest";

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** A copy of the salt project under another ID and title. */
function titled(id: string, title: string): ProjectRow {
  return { ...salt, id: `019a5f2e-0000-7000-8000-00000000010${id}`, title };
}

describe("sortProjects", () => {
  it.each<[ProjectSort, ProjectRow[]]>([
    ["editedAt-descending", [harbor, cartographer, salt, notebooks]],
    ["editedAt-ascending", [notebooks, salt, cartographer, harbor]],
    ["createdAt-descending", [cartographer, harbor, notebooks, salt]],
    ["createdAt-ascending", [salt, notebooks, harbor, cartographer]],
    ["title-ascending", [notebooks, harbor, salt, cartographer]],
    ["title-descending", [cartographer, salt, harbor, notebooks]],
  ])("sorts by %o", (sort, expected) => {
    expect(sortProjects(projects.toReversed(), sort, collator)).toEqual(expected);
  });

  it("compares titles by their letters and numbers, whatever their case and accents", () => {
    const rows = [titled("1", "Chapter 10"), titled("2", "chapter 9"), titled("3", "Écho"), titled("4", "Apple")];
    const sorted = sortProjects(rows, "title-ascending", collator);

    expect(sorted.map(({ title }) => title)).toEqual(["Apple", "chapter 9", "Chapter 10", "Écho"]);
  });

  it("keeps projects that tie in the order of their IDs, in both orders", () => {
    const rows = [titled("3", "echo"), titled("1", "Écho"), titled("2", "ECHO")];

    for (const order of ["title-ascending", "title-descending"] as const) {
      const sorted = sortProjects(rows, order, collator);
      expect(sorted.map(({ id }) => id.at(-1))).toEqual(["1", "2", "3"]);
    }
  });
});

describe("parseProjectSort", () => {
  it.each(["editedAt-descending", "createdAt-ascending", "title-descending"])("reads %s", (value) => {
    expect(parseProjectSort(value)).toBe(value);
  });

  it.each([
    undefined,
    "",
    "constructor",
    "title",
    "title-up",
    "logo-ascending",
    "title-ascending-x",
    " title-ascending",
  ])("falls back to the last edited first for %o", (value) => {
    expect(parseProjectSort(value)).toEqual(DEFAULT_PROJECT_SORT);
  });
});
