import { withLocale } from "#lib/i18n/provider.fixture.js";

import {
  PROJECTS_PAGE,
  type ProjectsControllerOptions,
  type ProjectsModel,
  createProjectsController,
} from "./controller.svelte";
import {
  cartographer,
  chosenLogo,
  fixedProjectsController,
  harbor,
  lanternLogo,
  logoShapes,
  longest,
  manyProjects,
  newProjectEditor,
  notebooks,
  now,
  projects,
  salt,
} from "./projects.fixture";
import ProjectsScreen from "./screen.svelte";
import { readProjectsQuery } from "./search";
import { DEFAULT_PROJECT_SORT } from "./sort";

import { flushSync } from "svelte";

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import "@a-novel-kit/uikit-fonts/fonts.css";
import "@a-novel-kit/uikit-tokens/tokens.css";
import { Language } from "@a-novel/service-narrative-engine-rest";

const ready = { status: "ready", now, projects } as const;

/** The default controller over the fixture's projects, in English, with no query in the address. */
function projectsController(options: Partial<ProjectsControllerOptions> = {}) {
  return createProjectsController({
    getModel: () => ready,
    defaultLanguage: Language.En,
    language: "en",
    genres: {},
    retryHref: "/projects",
    getQuery: () => "",
    initialSort: DEFAULT_PROJECT_SORT,
    submit: vi.fn(),
    ...options,
  });
}

/** The visible titles in reading order. */
function rowNames(): (string | null)[] {
  return page
    .getByRole("article")
    .elements()
    .map((row) => row.querySelector("h2")?.textContent ?? null);
}

describe("projects screen", () => {
  it("starts the title as high without projects as over a list of them", async () => {
    // The title's distance from the top of the screen, in one state of the page.
    async function titleOffset(model: ProjectsModel) {
      const view = await render(ProjectsScreen, { controller: fixedProjectsController({ model }) }, withLocale());
      await expect.element(page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
      const offset =
        page.getByRole("heading", { level: 1 }).element().getBoundingClientRect().top -
        view.container.getBoundingClientRect().top;
      view.unmount();
      return offset;
    }

    const empty: ProjectsModel = { status: "ready", now, projects: [] };
    expect(await titleOffset(empty)).toBeCloseTo(await titleOffset(ready), 0);
  });

  it("lists each project as a row with its language, genres and tags, which offers no edit", async () => {
    await page.viewport(1366, 800);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: fixedProjectsController({ model: ready }) }, withLocale());

    await expect.element(page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
    const titles = page
      .getByRole("heading", { level: 2 })
      .elements()
      .map((heading) => heading.textContent);
    expect(titles).toEqual(projects.map(({ title }) => title));
    const newest = page.getByRole("article", { name: harbor.title });
    const [edited, created] = newest.getByRole("time").elements();
    expect(edited!.textContent?.trim()).toBe("Edited 5 minutes ago");
    const date = harbor.createdAt.toLocaleDateString("en", { dateStyle: "medium" });
    expect(created!.textContent?.trim()).toBe(`Created ${date}`);
    expect(newest.getByRole("button").element().hasAttribute("title")).toBe(false);
    const flag = newest.getByRole("img", { name: "Français" }).element();
    expect(flag.parentElement!.innerText).toBe("");
    const creation = created!.getBoundingClientRect();
    const dateGap = creation.top - edited!.getBoundingClientRect().bottom;
    expect(flag.parentElement!.getBoundingClientRect().top - creation.bottom).toBeGreaterThan(dateGap);
    const chevron = newest.getByRole("button").element().querySelector("svg")!;
    const icons = newest.element().querySelectorAll("time svg");
    expect(icons).toHaveLength(2);
    for (const icon of icons) {
      expect(icon.getBoundingClientRect().width).toBe(chevron.getBoundingClientRect().width);
      expect(icon.getBoundingClientRect().width).toBe(16);
      expect(icon.getBoundingClientRect().right).toBeCloseTo(flag.getBoundingClientRect().right, 0);
    }

    const row = page.getByRole("article", { name: notebooks.title });
    expect(getComputedStyle(newest.element().querySelector("time")!).color).toBe(
      getComputedStyle(row.element().querySelector("time")!).color
    );
    await expect.element(row.getByRole("img", { name: "Français" })).toBeVisible();
    await expect.element(row.getByText("Psychological")).toBeVisible();
    await expect.element(row.getByText("huis-clos")).toBeVisible();
    await expect.element(row.getByRole("button", { name: /edit/i })).not.toBeInTheDocument();
  });

  it("names a genre in the reader's language, while the project keeps its identifier", async () => {
    // A phone opens the genres on their own screen, so the chips sit in the dialog on a wider one.
    await page.viewport(1280, 800);
    onTestFinished(() => page.viewport(414, 896));
    const rows = await render(
      ProjectsScreen,
      { controller: fixedProjectsController({ model: ready }) },
      withLocale("fr")
    );
    await expect.element(page.getByRole("article", { name: notebooks.title }).getByText("Psychologique")).toBeVisible();
    rows.unmount();

    const spy = vi.fn();
    const controller = fixedProjectsController({ model: ready, editor: newProjectEditor() }, spy);
    render(ProjectsScreen, { controller }, withLocale("fr"));
    await page.getByRole("dialog").getByRole("checkbox", { name: "Mystère" }).click();
    expect(spy).toHaveBeenCalledWith("genreChips.setValue", ["mystery"]);
  });

  it("counts every project of the list, not only the page shown, and asks for the next page once the end comes near", async () => {
    const spy = vi.fn();
    const controller = fixedProjectsController({ model: ready, visible: projects.slice(0, 2), more: true }, spy);
    render(ProjectsScreen, { controller }, withLocale());

    await expect.element(page.getByText(`${projects.length} projects`, { exact: true })).toBeVisible();
    const loader = page.getByText("Loading more projects");
    await expect.element(loader).toBeInTheDocument();
    loader.element().scrollIntoView();
    await expect.poll(() => spy.mock.calls).toContainEqual(["loadMore"]);
  });

  it("shows page after page as the writer scrolls, until every project shows", async () => {
    const rows = manyProjects(2 * PROJECTS_PAGE + 3);
    const controller = projectsController({ getModel: () => ({ status: "ready", now, projects: rows }) });
    render(ProjectsScreen, { controller }, withLocale());

    const cards = page.getByRole("article");
    await expect.poll(() => cards.elements().length).toBe(PROJECTS_PAGE);
    for (const shown of [2 * PROJECTS_PAGE, rows.length]) {
      page.getByText("Loading more projects").element().scrollIntoView();
      await expect.poll(() => cards.elements().length).toBe(shown);
    }
    await expect.element(page.getByText("Loading more projects")).not.toBeInTheDocument();
  });

  it("searches as the writer types, counts the results, and changes the order from the header", async () => {
    // A wide screen, where every project fits on the first page and the header holds the search and the sort.
    await page.viewport(1280, 800);
    onTestFinished(() => page.viewport(414, 896));
    const onSearch = vi.fn();
    const onSortChange = vi.fn();
    render(ProjectsScreen, { controller: projectsController({ onSearch, onSortChange }) }, withLocale());

    await page.getByRole("searchbox", { name: "Search projects" }).fill("car");
    await expect.poll(rowNames).toEqual([cartographer.title, notebooks.title]);
    await expect.element(page.getByRole("status")).toHaveTextContent("4 projects · 2 results");
    expect(onSearch).toHaveBeenLastCalledWith("car");

    await page.getByRole("searchbox", { name: "Search projects" }).fill("");
    await expect.element(page.getByRole("status")).toHaveTextContent(`${projects.length} projects`);
    await expect.element(page.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Recently edited");
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Oldest edits first" }).click();
    await expect.poll(rowNames).toEqual([notebooks.title, salt.title, cartographer.title, harbor.title]);
    expect(onSortChange).toHaveBeenLastCalledWith("editedAt-ascending");

    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Recently edited" }).click();
    await expect.poll(rowNames).toEqual(projects.map(({ title }) => title));
  });

  it.each([320, 1366])(
    "keeps a large total and matches in the footer without resizing search at %ipx",
    async (width) => {
      await page.viewport(width, 844);
      onTestFinished(() => page.viewport(414, 896));
      const model = { ...ready, projects: [salt, ...manyProjects(99)] };
      render(ProjectsScreen, { controller: projectsController({ getModel: () => model }) }, withLocale());

      const counts = page.getByRole("status").filter({ hasText: "100 projects" });
      const search = page.getByRole("searchbox");
      await expect.element(counts).toHaveTextContent("100 projects");
      const footer = counts.element().getBoundingClientRect();
      expect(getComputedStyle(counts.element()).borderBlockStartWidth).toBe("0px");
      expect(footer.top).toBeGreaterThan(window.innerHeight / 2);
      expect(footer.bottom).toBeLessThanOrEqual(window.innerHeight);
      const fieldWidth = search.element().getBoundingClientRect().width;

      await search.fill("salt");
      await expect.element(counts).toHaveTextContent("100 projects · 1 result");
      expect(counts.element().getBoundingClientRect().height).toBe(footer.height);
      expect(search.element().getBoundingClientRect().width).toBe(fieldWidth);
      await expect.element(search).toHaveFocus();
      await search.fill(" ");
      await expect.element(counts).toHaveTextContent("100 projects");
    }
  );

  it("leads the header with search, then sort and creation", async () => {
    await page.viewport(1280, 800);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: projectsController() }, withLocale());

    await page.getByRole("searchbox", { name: "Search projects" }).click();
    await userEvent.tab();
    await expect.element(page.getByRole("combobox", { name: "Sort by" })).toHaveFocus();
    await userEvent.tab();
    await expect.element(page.getByRole("button", { name: "Create a project" })).toHaveFocus();
  });

  // A phone keeps the sort in the header, beside the title, as a wider screen does.
  it.each([
    [414, 896],
    [1280, 800],
  ])("sorts by another field from the header at %ipx", async (width, height) => {
    await page.viewport(width, height);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: projectsController() }, withLocale());

    await page.getByRole("combobox", { name: "Sort by" }).click();
    await page.getByRole("option", { name: "Title A to Z" }).click();
    await expect.element(page.getByRole("option", { name: "Title A to Z" })).not.toBeInTheDocument();
    await expect.element(page.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Title A to Z");
    await expect.poll(rowNames).toEqual([notebooks.title, harbor.title, salt.title, cartographer.title]);
  });

  it("names the sort's field and order in the reader's language, and asks the controller for each choice", async () => {
    const spy = vi.fn();
    const sort = "createdAt-ascending" as const;
    render(
      ProjectsScreen,
      { controller: fixedProjectsController({ model: ready, sort }, spy, { sortSelectOpen: true }) },
      withLocale("fr")
    );

    await expect.element(page.getByRole("combobox", { name: "Trier par" })).toHaveTextContent("Projets anciens");

    await page.getByRole("option", { name: "Titre de Z à A" }).click();
    expect(spy).toHaveBeenCalledWith("sortSelect.select", "title-descending");
  });

  it("follows the query a navigation brings, and keeps the writer's own through a load that keeps the address", async () => {
    let url = $state(new URL("https://studio.test/projects?q=salt"));
    render(
      ProjectsScreen,
      { controller: projectsController({ getQuery: () => readProjectsQuery(url.searchParams) }) },
      withLocale()
    );
    const search = page.getByRole("searchbox", { name: "Search projects" });
    await expect.element(search).toHaveValue("salt");
    await expect.poll(rowNames).toEqual([salt.title]);

    await search.fill("heures");
    url = new URL("https://studio.test/projects?q=salt");
    flushSync();
    expect(rowNames()).toEqual([harbor.title]);

    url = new URL("https://studio.test/projects?q=carnets");
    await expect.element(search).toHaveValue("carnets");
    await expect.poll(rowNames).toEqual([notebooks.title]);
  });

  it("says no project matches the search", async () => {
    const controller = fixedProjectsController({ model: ready, query: "dragon", matched: 0, visible: [] });
    render(ProjectsScreen, { controller }, withLocale());

    await expect.element(page.getByRole("heading", { name: "No project matches your search", level: 2 })).toBeVisible();
    await expect.element(page.getByRole("status")).toHaveTextContent("4 projects · 0 results");
    await expect.element(page.getByRole("article")).not.toBeInTheDocument();
  });

  it("clears an empty search and returns focus to the visible search field", async () => {
    const onSearch = vi.fn();
    const controller = projectsController({ getQuery: () => "dragon", onSearch });
    render(ProjectsScreen, { controller }, withLocale());

    await page.getByRole("button", { name: "Clear search" }).click();
    await expect.element(page.getByRole("searchbox")).toHaveFocus();
    expect(onSearch).toHaveBeenCalledWith("");
    await expect.poll(rowNames).toEqual(projects.map(({ title }) => title));
  });

  it("says the projects are loading while the browser reads them for the first time", async () => {
    render(ProjectsScreen, { controller: fixedProjectsController({ model: { status: "loading" } }) }, withLocale("fr"));

    await expect.element(page.getByRole("heading", { name: "Chargement de vos projets", level: 2 })).toBeVisible();
    await expect.element(page.getByRole("button", { name: "Créer un premier projet" })).not.toBeInTheDocument();
  });

  it("centers the list at the same width as the header on a wide screen", async () => {
    await page.viewport(1920, 1080);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: fixedProjectsController({ model: ready }) }, withLocale());
    const article = page.getByRole("article", { name: notebooks.title });
    await expect.element(article).toBeVisible();

    const card = article.element().closest("li")!;
    const measure = card.parentElement!.appendChild(document.createElement("div"));
    measure.style.inlineSize = "var(--layout-container-md)";
    const expected = measure.getBoundingClientRect().width;
    measure.remove();

    const box = card.getBoundingClientRect();
    // An unknown token would leave both at the whole width, so the card must stay well under it.
    expect(box.width).toBeLessThan(window.innerWidth);
    expect(box.width).toBeCloseTo(expected, 0);
    expect(box.left).toBeCloseTo(window.innerWidth - box.right, 0);
  });

  it("keeps the title readable with or without a logo", async () => {
    render(ProjectsScreen, { controller: fixedProjectsController({ model: ready }) }, withLocale());

    const pictured = page.getByRole("article", { name: harbor.title });
    await expect.element(pictured.getByText(harbor.title, { exact: true })).toBeVisible();
    expect(pictured.element().querySelector("img")?.getAttribute("src")).toBe(harbor.logo);

    const plain = page.getByRole("article", { name: notebooks.title });
    await expect.element(plain.getByRole("heading", { level: 2 })).toHaveTextContent(notebooks.title);
    expect(plain.element().querySelector("img")).toBeNull();
  });

  it.each([640, 1366])(
    "fits the whole logo and frees the column for absent or broken images at %ipx",
    async (width) => {
      await page.viewport(width, 1000);
      onTestFinished(() => page.viewport(414, 896));
      const square = { ...cartographer, id: "square", title: "Square", logo: lanternLogo };
      const broken = { ...notebooks, id: "broken", title: "Broken", logo: "data:image/png;base64,AA==" };
      const model = {
        ...ready,
        projects: [...logoShapes, square, broken],
      };
      render(ProjectsScreen, { controller: fixedProjectsController({ model }) }, withLocale());

      const rows = page.getByRole("article");
      await expect.poll(() => rows.elements().length).toBe(model.projects.length);
      const first = rows.elements()[0]!;
      const start = first.querySelector("img")!.getBoundingClientRect().left;
      const title = first.querySelector("h2")!.getBoundingClientRect().left;
      const right = first.querySelector("button")!.getBoundingClientRect().right;
      expect(title).toBeGreaterThan(start);
      for (const row of rows.elements()) {
        const heading = row.querySelector("h2")!;
        if (heading.textContent === salt.title || heading.textContent === broken.title) {
          await expect.poll(() => row.querySelector("img")).toBeNull();
          expect(heading.getBoundingClientRect().left).toBe(start);
        } else {
          const logo = row.querySelector("img")!;
          await expect.poll(() => logo.naturalWidth).toBeGreaterThan(0);
          const box = logo.getBoundingClientRect();
          expect(box.width).toBeGreaterThanOrEqual(2 * box.height);
          expect(getComputedStyle(logo).objectFit).toBe("contain");
          expect(getComputedStyle(logo).backgroundColor).toBe("rgba(0, 0, 0, 0)");
          expect(heading.getBoundingClientRect().left).toBe(title);
        }
        expect(row.querySelector("button")!.getBoundingClientRect().right).toBe(right);
      }
    }
  );

  it.each([320, 1366])(
    "keeps the full premise and every label readable at the project limits at %ipx",
    async (width) => {
      await page.viewport(width, 844);
      onTestFinished(() => page.viewport(414, 896));
      const model = { ...ready, projects: [harbor, longest, cartographer] };
      render(
        ProjectsScreen,
        { controller: fixedProjectsController({ model, expandedIDs: [longest.id] }) },
        withLocale()
      );
      const row = page.getByRole("article", { name: longest.title });
      await expect.element(row.getByRole("heading")).toBeVisible();
      expect(row.element().querySelector("p")!.textContent).toHaveLength(20_000);
      expect(row.getByRole("listitem").elements()).toHaveLength(20);
      expect(longest.title).toHaveLength(80);
      for (const tag of longest.tags) expect(tag).toHaveLength(24);
      expect(row.element().scrollWidth).toBe(row.element().clientWidth);
      await expect.element(page.getByRole("article", { name: cartographer.title })).toBeVisible();
    }
  );

  it("makes each preview one target and leaves open text selectable", async () => {
    await page.viewport(1280, 800);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: projectsController() }, withLocale());
    const row = page.getByRole("article", { name: harbor.title });
    const details = row.getByRole("button");
    await expect.element(details).toBeVisible();

    function target(element: Element) {
      const { x, y, width, height } = element.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2);
    }

    const premise = row.getByText(harbor.premise).element();
    const logo = row.element().querySelector("img")!;
    await expect.poll(() => logo.naturalWidth).toBeGreaterThan(0);
    for (const element of [logo, row.getByRole("heading").element(), premise, row.getByText("Drama").element()]) {
      expect(target(element)).toBe(details.element());
    }

    const top = premise.getBoundingClientRect().top;
    await details.click();
    await expect.element(details).toHaveAttribute("aria-expanded", "true");
    expect(target(premise)).toBe(premise);
    expect(premise.getBoundingClientRect().top).toBeCloseTo(top, 0);
    expect(row.element().querySelectorAll("img")).toHaveLength(1);
    await page.getByRole("article", { name: salt.title }).getByRole("button").click();
    await expect.element(details).toHaveAttribute("aria-expanded", "true");
  });

  it.each([320, 390])("lines up phone previews and opens the complete project at %ipx", async (width) => {
    await page.viewport(width, 844);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: projectsController() }, withLocale());
    const row = page.getByRole("article", { name: harbor.title });
    const plain = page.getByRole("article", { name: cartographer.title });
    await expect.element(row.getByRole("heading")).toBeVisible();
    const heading = row.getByRole("heading").element().getBoundingClientRect();
    await expect.element(row.element().querySelector("img")).not.toBeVisible();
    const flag = row.getByRole("img", { name: "Français" });
    await expect.element(flag).toBeVisible();
    expect(flag.element().parentElement!.innerText).toBe("");
    expect(row.getByRole("time").elements()).toHaveLength(1);
    const edited = row.getByRole("time").filter({ hasText: "Edited" });
    await expect.element(edited).toHaveAttribute("datetime", harbor.editedAt.toISOString());
    const clock = edited.element().getBoundingClientRect();
    const icon = flag.element().getBoundingClientRect();
    expect(clock.top).toBeGreaterThan(row.getByText("Drama").element().getBoundingClientRect().bottom);
    expect(icon.left).toBeGreaterThan(clock.right);
    expect(icon.top + icon.height / 2).toBeCloseTo(clock.top + clock.height / 2, 0);
    for (const item of [plain.getByRole("heading"), edited, row.getByText("Drama")]) {
      await expect.element(item).toBeVisible();
      expect(item.element().getBoundingClientRect().left).toBeCloseTo(heading.left, 0);
    }
    await expect.element(row.getByText(harbor.premise)).not.toBeVisible();
    await expect.element(row.getByText("roman-maritime")).not.toBeVisible();
    await expect.element(row.getByText("+2")).toBeVisible();
    await row.getByRole("button").click();
    await expect.element(row.getByText(harbor.premise)).toBeVisible();
    await expect.element(flag).toBeVisible();
    const created = row.getByRole("time").filter({ hasText: "Created" });
    await expect.element(created).toHaveAttribute("datetime", harbor.createdAt.toISOString());
    for (const time of [edited, created]) {
      expect(time.element().querySelector("svg")!.getBoundingClientRect().width).toBeGreaterThan(0);
      const event = time.getByText(/^(Edited|Created)$/).element();
      expect(event.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    }
    await expect.element(row.getByText("roman-maritime")).toBeVisible();
    await expect.element(row.getByText("+2")).not.toBeInTheDocument();
  });

  it("opens a project’s details by keyboard and keeps its title visible on a phone", async () => {
    await page.viewport(320, 740);
    onTestFinished(() => page.viewport(414, 896));
    render(ProjectsScreen, { controller: projectsController() }, withLocale());
    const row = page.getByRole("article", { name: cartographer.title });
    const details = row.getByRole("button", { name: `Details for ${cartographer.title}` });
    await expect.element(details).toHaveAttribute("aria-expanded", "false");
    const heading = row.getByRole("heading").element();
    expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(details.element().getBoundingClientRect().left);
    await details.click();
    const created = row.getByRole("time", { includeHidden: true }).filter({ hasText: "Created" });
    await expect.element(created).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect.element(details).toHaveAttribute("aria-expanded", "false");
    await expect.element(created).not.toBeVisible();
    await expect.element(row.getByText(cartographer.premise)).not.toBeVisible();
  });

  it("returns focus to the invalid field from the save summary", async () => {
    const controller = projectsController({
      submit: async () => ({ status: "invalid", issues: [{ field: "title", code: "required" }] }),
    });
    render(ProjectsScreen, { controller }, withLocale());
    await page.getByRole("button", { name: "Create a project" }).click();
    await page.getByRole("button", { name: "Create project" }).click();
    await expect.element(page.getByRole("alert")).toHaveFocus();
    await page.getByRole("link", { name: "Give the project a title." }).click();
    await expect.element(page.getByRole("textbox", { name: "Title" })).toHaveFocus();
    await page.getByRole("button", { name: "Create project" }).click();
    await expect.element(page.getByRole("alert")).toHaveFocus();
  });

  it("keeps the draft and asks the writer to check before repeating an unconfirmed save", async () => {
    const controller = projectsController({ submit: vi.fn().mockRejectedValue(new Error("Offline")) });
    render(ProjectsScreen, { controller }, withLocale());
    await page.getByRole("button", { name: "Create a project" }).click();
    const title = page.getByRole("textbox", { name: "Title" });
    await title.fill(harbor.title);
    await page.getByRole("button", { name: "Create project" }).click();
    const alert = page.getByRole("alert");
    await expect.element(alert).toHaveFocus();
    await expect.element(alert.getByText("Check your projects in another tab before trying again.")).toBeVisible();
    await expect.element(title).toHaveValue(harbor.title);
  });

  it("retries a failed logo on the saved project without offering to create it again", async () => {
    const project = { ...harbor, updatedAt: now };
    const submit = vi
      .fn<ProjectsControllerOptions["submit"]>()
      .mockResolvedValueOnce({ status: "failed", feedback: "serviceUnavailable", project })
      .mockResolvedValueOnce({ status: "saved", project });
    render(ProjectsScreen, { controller: projectsController({ submit }) }, withLocale());
    await page.getByRole("button", { name: "Create a project" }).click();
    await page.getByRole("textbox", { name: "Title" }).fill(harbor.title);
    await page.getByRole("button", { name: "Create project" }).click();
    await expect
      .element(page.getByRole("alert", { name: "Project saved. The logo still needs attention." }))
      .toHaveFocus();
    await page.getByRole("button", { name: "Save changes" }).click();
    expect(submit.mock.calls[1]?.[0].get("id")).toBe(project.id);
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  });

  it("starts the first project from the invitation", async () => {
    const spy = vi.fn();
    const empty: ProjectsModel = { status: "ready", now, projects: [] };
    render(ProjectsScreen, { controller: fixedProjectsController({ model: empty }, spy) }, withLocale("fr"));

    await page.getByRole("button", { name: "Créer un premier projet" }).click();
    expect(spy).toHaveBeenCalledExactlyOnceWith("create");
  });

  it("offers to reload when the projects cannot be read", async () => {
    render(ProjectsScreen, { controller: fixedProjectsController({ model: { status: "unavailable" } }) }, withLocale());

    await expect
      .element(page.getByRole("link", { name: "Reload page" }))
      .toHaveAttribute("data-sveltekit-reload", "true");
  });

  it("saves the dialog's fields through the controller", async () => {
    // A phone opens the genres on their own screen, so the chips sit in the dialog on a wider one.
    await page.viewport(1280, 800);
    onTestFinished(() => page.viewport(414, 896));
    const spy = vi.fn();
    const genres = ["fantasy", "horror"];
    const controller = fixedProjectsController({ model: ready, editor: newProjectEditor() }, spy, { genres });
    render(ProjectsScreen, { controller }, withLocale());

    const dialog = page.getByRole("dialog", { name: "New project" });
    await expect.element(dialog.getByText(/Sync and AI features use the project language/)).toBeVisible();
    await expect.element(dialog.getByText(/2:1 and at least 256 × 128 px/)).toBeVisible();
    await dialog.getByRole("textbox", { name: "Title" }).fill("Salt");
    await dialog.getByRole("textbox", { name: "Premise" }).fill("A lighthouse keeper's last winter.");
    // The chips show the controller's choice, so a click asks it to add the genre rather than checking the box.
    await dialog.getByRole("checkbox", { name: "Mystery" }).click();
    expect(spy).toHaveBeenCalledWith("genreChips.setValue", [...genres, "mystery"]);
    await dialog.getByRole("button", { name: "Create project" }).click();

    const form = spy.mock.calls.find(([request]) => request === "save")?.[1] as FormData | undefined;
    expect(form?.get("title")).toBe("Salt");
    expect(form?.get("premise")).toBe("A lighthouse keeper's last winter.");
    expect(form?.get("language")).toBe("en");
    expect(form?.getAll("genres")).toEqual(["fantasy", "horror"]);
  });

  it("chooses and removes the logo through the controller", async () => {
    const spy = vi.fn();
    render(
      ProjectsScreen,
      { controller: fixedProjectsController({ model: ready, editor: newProjectEditor({ logo: chosenLogo }) }, spy) },
      withLocale()
    );

    const file = new File(["image"], "logo.png", { type: "image/png" });
    await userEvent.upload(page.getByLabelText("Logo"), file);
    expect(spy).toHaveBeenCalledWith("chooseLogo", file);

    await page.getByRole("button", { name: "Remove lantern.png" }).click();
    expect(spy).toHaveBeenCalledWith("removeLogo");
  });

  it("shows why the save failed in the dialog", async () => {
    const editor = newProjectEditor({ failure: { status: "failed", feedback: "projectsFull" } });
    render(ProjectsScreen, { controller: fixedProjectsController({ model: ready, editor }) }, withLocale());

    await expect
      .element(
        page
          .getByRole("dialog")
          .getByText("You’ve reached the limit of 100 projects. Close this window to return to your projects.")
      )
      .toBeVisible();
    await expect.element(page.getByRole("button", { name: "Create project" })).not.toBeInTheDocument();
  });

  it("closes the dialog on cancel, though the click still reaches the dialog once its project is gone", async () => {
    // The real controller drops the project the moment it closes, which a fixed one never does.
    const controller = projectsController();
    const errors: unknown[] = [];
    const collect = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener("error", collect);
    onTestFinished(() => window.removeEventListener("error", collect));
    render(ProjectsScreen, { controller }, withLocale());

    controller.create();
    await page.getByRole("dialog", { name: "New project" }).getByRole("button", { name: "Cancel" }).click();

    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(errors).toEqual([]);
  });
});
