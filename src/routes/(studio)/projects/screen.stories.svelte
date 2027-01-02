<script module lang="ts">
  import { createStorybookTranslator } from "#lib/i18n/storybook.js";

  import { PROJECTS_PAGE, type ProjectsControllerState, type ProjectsModel } from "./controller.svelte";
  import {
    cartographer,
    chosenLogo,
    fixedProjectsController,
    harbor,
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

  import { reviewStoryGlobals } from "@a-novel-kit/uikit-storybook";

  import { defineMeta } from "@storybook/sveltekit";
  import type { StoryContext } from "@storybook/sveltekit";
  import { expect, within } from "storybook/test";

  const ready: ProjectsModel = { status: "ready", now, projects };
  const stress: ProjectsModel = { status: "ready", now, projects: [harbor, longest, cartographer, salt, notebooks] };
  const empty: ProjectsModel = { status: "ready", now, projects: [] };
  const many = manyProjects(41);
  const firstPage: ProjectsModel = { status: "ready", now, projects: many };
  const filledDialog = { genres: ["mystery", "historical", "drama"], tags: ["roman-maritime", "années-50"] };
  const searchResults = { model: ready, query: "car", matched: 2, visible: [cartographer, notebooks] };
  const noSearchResult = { model: ready, query: "dragon", matched: 0, visible: [] };
  const byTitle: Partial<ProjectsControllerState> = {
    model: ready,
    sort: "title-ascending",
    visible: [notebooks, harbor, salt, cartographer],
  };

  const { Story } = defineMeta({
    title: "Projects/Screen",
    component: ProjectsScreen,
    parameters: {
      layout: "fullscreen",
      docs: {
        description: {
          component:
            "The writer's projects, the last edited first unless the writer sorts them otherwise, and a search that keeps those that match. A writer without any is invited to create the first one; the dialog creates a project, with its logo.",
        },
      },
    },
  });

  /** Checks that a writer without projects finds only the invitation to create the first one. */
  async function verifyFirstProject({ canvasElement, globals }: Pick<StoryContext, "canvasElement" | "globals">) {
    const canvas = within(canvasElement);
    const t = createStorybookTranslator(globals);
    await expect(canvas.getByRole("heading", { name: t("projects.empty.title") })).toBeVisible();
    await expect(canvas.getByRole("button", { name: t("projects.empty.action") })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: t("projects.new") })).not.toBeInTheDocument();
    await expect(canvas.queryByRole("search")).not.toBeInTheDocument();
  }
</script>

<Story
  name="Projects, desktop"
  exportName="ProjectsDesktop"
  args={{ controller: fixedProjectsController({ model: ready }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Projects, mobile"
  exportName="ProjectsMobile"
  args={{ controller: fixedProjectsController({ model: ready }) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="Logo proportions"
  exportName="LogoProportions"
  args={{ controller: fixedProjectsController({ model: { status: "ready", now, projects: logoShapes } }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Longest values, desktop"
  exportName="LongestDesktop"
  args={{ controller: fixedProjectsController({ model: stress }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Full project details"
  exportName="ProjectDetails"
  args={{ controller: fixedProjectsController({ model: stress, expandedIDs: [longest.id] }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Longest values, mobile"
  exportName="LongestMobile"
  args={{ controller: fixedProjectsController({ model: stress }) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="Projects, French"
  exportName="ProjectsFrench"
  args={{ controller: fixedProjectsController({ model: ready }) }}
  globals={{ ...reviewStoryGlobals.desktop, locale: "fr" }}
/>

<Story
  name="Search results"
  exportName="SearchResults"
  args={{ controller: fixedProjectsController(searchResults) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Search results, mobile"
  exportName="SearchResultsMobile"
  args={{ controller: fixedProjectsController(searchResults) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="No search result"
  exportName="NoSearchResult"
  args={{ controller: fixedProjectsController(noSearchResult) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="No search result, mobile"
  exportName="NoSearchResultMobile"
  args={{ controller: fixedProjectsController(noSearchResult) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="Sorted by title"
  exportName="SortedByTitle"
  args={{ controller: fixedProjectsController(byTitle) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Choosing the sort"
  exportName="ChoosingTheSort"
  args={{ controller: fixedProjectsController({ model: ready }, undefined, { sortSelectOpen: true }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Choosing the sort, mobile"
  exportName="ChoosingTheSortMobile"
  args={{ controller: fixedProjectsController({ model: ready }, undefined, { sortSelectOpen: true }) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="First project, desktop"
  exportName="EmptyDesktop"
  args={{ controller: fixedProjectsController({ model: empty }) }}
  globals={reviewStoryGlobals.desktop}
  play={verifyFirstProject}
/>

<Story
  name="First project, mobile"
  exportName="EmptyMobile"
  args={{ controller: fixedProjectsController({ model: empty }) }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="Starting"
  args={{ controller: fixedProjectsController({ model: { status: "starting" } }) }}
  parameters={{
    docs: {
      description: {
        story:
          "The page before it runs in the browser. Only a browser without JavaScript shows its notice, which says the list needs it.",
      },
    },
  }}
/>

<Story name="Loading" args={{ controller: fixedProjectsController({ model: { status: "loading" } }) }} />

<Story name="Unavailable" args={{ controller: fixedProjectsController({ model: { status: "unavailable" } }) }} />

<Story
  name="Rate limited"
  exportName="RateLimited"
  args={{ controller: fixedProjectsController({ model: { status: "rate-limited" } }) }}
/>

<Story
  name="New project"
  exportName="NewProject"
  args={{ controller: fixedProjectsController({ model: ready, editor: newProjectEditor() }) }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="New project, with its logo"
  exportName="NewProjectLogo"
  args={{
    controller: fixedProjectsController(
      { model: ready, editor: newProjectEditor({ logo: chosenLogo }) },
      undefined,
      filledDialog
    ),
  }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="New project, searching genres"
  exportName="NewProjectGenreSearch"
  args={{
    controller: fixedProjectsController({ model: ready, editor: newProjectEditor() }, undefined, {
      ...filledDialog,
      genreQuery: "punk",
    }),
  }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="New project, mobile"
  exportName="NewProjectMobile"
  args={{
    controller: fixedProjectsController(
      { model: ready, editor: newProjectEditor({ logo: chosenLogo }) },
      undefined,
      filledDialog
    ),
  }}
  globals={reviewStoryGlobals.mobile}
/>

<Story
  name="New project, choosing its language"
  exportName="NewProjectLanguage"
  args={{
    controller: fixedProjectsController({ model: ready, editor: newProjectEditor() }, undefined, {
      languageOpen: true,
    }),
  }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="More projects below"
  exportName="MoreBelow"
  args={{
    controller: fixedProjectsController({
      model: firstPage,
      visible: many.slice(0, PROJECTS_PAGE),
      more: true,
    }),
  }}
  globals={reviewStoryGlobals.desktop}
/>

<Story
  name="Refusals"
  args={{
    controller: fixedProjectsController({
      model: ready,
      editor: newProjectEditor({
        failure: {
          status: "invalid",
          issues: [
            { field: "title", code: "required" },
            { field: "premise", code: "tooLong" },
          ],
        },
        logoRefusal: "unreadable",
      }),
    }),
  }}
/>

<Story
  name="Service failure"
  exportName="ServiceFailure"
  args={{
    controller: fixedProjectsController({
      model: ready,
      editor: newProjectEditor({ failure: { status: "failed", feedback: "serviceUnavailable" } }),
    }),
  }}
/>

<Story
  name="Project saved, logo refused"
  exportName="LogoRefused"
  args={{
    controller: fixedProjectsController({
      model: ready,
      editor: newProjectEditor({
        savedID: harbor.id,
        logo: chosenLogo,
        logoRefusal: "dimensions",
        failure: { status: "logo-refused", project: { ...harbor, updatedAt: now }, refusal: "dimensions" },
      }),
    }),
  }}
/>

<Story
  name="Project limit reached"
  exportName="ProjectLimit"
  args={{
    controller: fixedProjectsController({
      model: ready,
      editor: newProjectEditor({ failure: { status: "failed", feedback: "projectsFull" } }),
    }),
  }}
/>

<Story
  name="Saving"
  args={{ controller: fixedProjectsController({ model: ready, editor: newProjectEditor({ saving: true }) }) }}
/>
