import type { ProjectRow } from "./controller.svelte";

import { savePreference } from "@a-novel-kit/nodelib-browser/preferences";

// Each choice is also its stored cookie value. Ties always keep ID order.
const sorts = {
  "editedAt-descending": ["editedAt", -1],
  "editedAt-ascending": ["editedAt", 1],
  "createdAt-descending": ["createdAt", -1],
  "createdAt-ascending": ["createdAt", 1],
  "title-ascending": ["title", 1],
  "title-descending": ["title", -1],
} as const;

/** A complete order the writer can choose in one step. */
export type ProjectSort = keyof typeof sorts;

export const DEFAULT_PROJECT_SORT: ProjectSort = "editedAt-descending";
export const PROJECT_SORT_COOKIE = "project-sort";

/** Ignores unknown cookie values, including inherited property names. */
export function parseProjectSort(value: string | undefined): ProjectSort {
  return value && Object.hasOwn(sorts, value) ? (value as ProjectSort) : DEFAULT_PROJECT_SORT;
}

/** Keeps the chosen order for the next visit. */
export function saveProjectSort(sort: ProjectSort): void {
  savePreference(PROJECT_SORT_COOKIE, sort);
}

/** Compares titles in the interface language and dates by instant. */
export function sortProjects(
  projects: readonly ProjectRow[],
  sort: ProjectSort,
  collator: Intl.Collator
): ProjectRow[] {
  const [field, direction] = sorts[sort];
  return projects.toSorted((a, b) => {
    const difference = field === "title" ? collator.compare(a.title, b.title) : a[field].getTime() - b[field].getTime();
    return direction * difference || compareIDs(a, b);
  });
}

function compareIDs(a: ProjectRow, b: ProjectRow): number {
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}
