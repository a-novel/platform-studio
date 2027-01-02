import { expect, home, signIn, test } from "./fixtures";

import { fileURLToPath } from "node:url";

import { screenshot } from "@a-novel-kit/nodelib-test/playwright";

import type { Locator, Page } from "playwright/test";

const logo = fileURLToPath(new URL("pictures/logo.png", import.meta.url));

/** Expects these rows in this order, by their titles. */
async function expectRows(page: Page, names: string[]) {
  const rows = page.getByRole("article");
  await expect(rows).toHaveCount(names.length);
  for (const [index, name] of names.entries()) await expect(rows.nth(index)).toHaveAccessibleName(name);
}

/** Whether a row's image loaded from Studio, which relays it from the narrative engine. */
async function loaded(image: Locator): Promise<boolean> {
  return await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0);
}

test("the root address sends a visitor without an account straight to the login", async ({ page }) => {
  const projects = page.waitForRequest((request) => new URL(request.url()).pathname === home);
  await page.goto("/");

  await projects;
  await expect(page.getByRole("dialog", { name: "Log in" })).toBeVisible();
});

// A phone opens the genres on their own screen: its field opens it, and Done closes it.
async function chooseGenres(page: Page, dialog: Locator, isMobile: boolean, genres: readonly string[]) {
  if (isMobile) await dialog.getByRole("group", { name: "Genres", exact: true }).getByRole("button").click();
  const chips = isMobile ? page.getByRole("dialog", { name: "Genres", exact: true }) : dialog;
  for (const genre of genres) await chips.getByRole("checkbox", { name: genre, exact: true }).check({ force: true });
  if (isMobile) await chips.getByRole("button", { name: "Done", exact: true }).click();
}

test("a writer creates projects with a logo, genres and tags, and finds the last edited first", async ({
  page,
  account,
  isMobile,
}, info) => {
  await signIn(page, account);
  await expect(page.getByRole("heading", { name: "Your first story" })).toBeVisible();

  // The first project, with a logo.
  await page.getByRole("button", { name: "Create your first project", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "New project" });
  await dialog.getByRole("textbox", { name: "Title" }).fill("Les Heures claires");
  await dialog.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "Français", exact: true }).click();
  await dialog.getByRole("textbox", { name: "Premise" }).fill("Marie attend un homme qui ne viendra pas.");
  await chooseGenres(page, dialog, isMobile, ["Drama", "Historical"]);
  // A space ends each tag, written in lower-kebab-case.
  await dialog.getByRole("textbox", { name: "Tags" }).pressSequentially("Roman-Maritime Années-50 ");
  await dialog.getByLabel("Logo", { exact: true }).setInputFiles(logo);
  await dialog.getByRole("button", { name: "Create project", exact: true }).click();
  await expect(dialog).toBeHidden();

  const harbor = page.getByRole("article", { name: "Les Heures claires" });
  await expect(harbor.getByText("Drama", { exact: true })).toBeVisible();
  await expect(harbor.getByText("Historical", { exact: true })).toBeVisible();
  await expect(harbor.getByRole("img", { name: "Français" })).toBeVisible();
  await expect(harbor.getByRole("time").filter({ hasText: "Edited" })).toBeVisible();
  const created = harbor.getByRole("time").filter({ hasText: "Created" });
  const image = harbor.locator("img");
  await expect(image).toHaveCount(1);
  if (isMobile) {
    await expect(image).toBeHidden();
    await expect(created).toBeHidden();
    await expect(harbor.getByText("+2", { exact: true })).toBeVisible();
    await harbor.getByRole("button").click();
  } else {
    await expect(image).toBeVisible();
    await expect.poll(() => loaded(image)).toBe(true);
  }
  await expect(created).toBeVisible();
  await expect(harbor.getByText("roman-maritime", { exact: true })).toBeVisible();
  await expect(harbor.getByText("années-50", { exact: true })).toBeVisible();
  if (isMobile) await harbor.getByRole("button").click();

  // A second project, without pictures, goes first.
  await page.getByRole("button", { name: "Create a project", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "New project" });
  await dialog.getByRole("textbox", { name: "Title" }).fill("Salt");
  await dialog.getByRole("button", { name: "Create project", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expectRows(page, ["Salt", "Les Heures claires"]);
  const counts = page.getByRole("status").filter({ hasText: "2 projects" });
  await expect(counts).toBeInViewport();
  await screenshot(page, info, "projects");

  // The browser keeps the projects, and the next load shows them as the narrative engine holds them.
  await page.reload();
  await expectRows(page, ["Salt", "Les Heures claires"]);

  // A search keeps the projects holding every word, in the address, and a sort reorders them.
  const search = page.getByRole("searchbox", { name: "Search projects", exact: true });
  await search.fill("historical drama");
  await expectRows(page, ["Les Heures claires"]);
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("historical drama");
  if (isMobile) {
    // The shell's links build on the address, so the menu keeps the search.
    const menu = page.getByRole("link", { name: "Open navigation", exact: true });
    await expect
      .poll(async () => new URL((await menu.getAttribute("href")) ?? "", page.url()).searchParams.get("q"))
      .toBe("historical drama");
  }

  // The address owns the search: leaving it clears the search, and Back brings it back. On a phone the menu
  // closes as the visitor leaves, which rewrites that entry, so Back keeps it closed.
  if (isMobile) await page.getByRole("link", { name: "Open navigation", exact: true }).click();
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(search).toHaveValue("");
  await expectRows(page, ["Salt", "Les Heures claires"]);
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "Studio", exact: true })).toBeHidden();
  await expect(search).toHaveValue("historical drama");
  await expectRows(page, ["Les Heures claires"]);
  await expect(counts).toHaveText("2 projects · 1 result");
  await search.fill("");
  await expect(counts).toHaveText("2 projects");
  await page.getByRole("combobox", { name: "Sort by", exact: true }).click();
  await page.getByRole("option", { name: "Title A to Z", exact: true }).click();
  await expectRows(page, ["Les Heures claires", "Salt"]);

  // A load keeps the sort.
  await page.reload();
  await expectRows(page, ["Les Heures claires", "Salt"]);

  // A load starts with the address's search.
  await page.goto(`${home}?q=salt`);
  await expect(search).toHaveValue("salt");
  await expectRows(page, ["Salt"]);
});

test("a project saved in one tab shows at once in the others, and in another browser once it signs in", async ({
  page,
  account,
  browser,
  isMobile,
}, info) => {
  await signIn(page, account);
  const welcome = "Your first story";
  await expect(page.getByRole("heading", { name: welcome })).toBeVisible();
  const tab = await page.context().newPage();
  await tab.goto(home);
  await expect(tab.getByRole("heading", { name: welcome })).toBeVisible();

  await page.getByRole("button", { name: "Create your first project", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "New project" });
  await dialog.getByRole("textbox", { name: "Title" }).fill("Salt");
  await dialog.getByLabel("Logo", { exact: true }).setInputFiles(logo);
  await dialog.getByRole("button", { name: "Create project", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expectRows(tab, ["Salt"]);

  // Another browser holds nothing yet: its first sweeps bring the project, then its logo.
  const { baseURL, extraHTTPHeaders } = info.project.use;
  const elsewhere = await browser.newContext({ baseURL, extraHTTPHeaders });
  const other = await elsewhere.newPage();
  await signIn(other, account);
  await expectRows(other, ["Salt"]);
  const syncedLogo = other.getByRole("article", { name: "Salt" }).locator("img");
  if (isMobile) {
    await expect(syncedLogo).toBeHidden();
    await other.setViewportSize({ width: 1280, height: 800 });
  }
  await expect(syncedLogo).toBeVisible();
  await expect.poll(() => loaded(syncedLogo)).toBe(true);
  await elsewhere.close();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the projects page says the list needs JavaScript", async ({ page, account }) => {
    await signIn(page, account);

    await expect(page.getByRole("heading", { name: "Your projects need JavaScript", level: 2 })).toBeVisible();
  });
});
