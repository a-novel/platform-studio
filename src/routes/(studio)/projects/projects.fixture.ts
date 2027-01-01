import type {
  LogoDraft,
  ProjectEditor,
  ProjectRow,
  ProjectsController,
  ProjectsControllerState,
} from "./controller.svelte";
import { DEFAULT_PROJECT_SORT, type ProjectSort } from "./sort";

import type { SelectController } from "@a-novel-kit/uikit";
import { Language } from "@a-novel/service-narrative-engine-rest";

/** Inlines an SVG as an image address, so stories and tests stay offline. */
function svg(width: number, height: number, body: string): string {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`
  )}`;
}

/** A square emblem, as a writer would upload a logo. */
export const lanternLogo = svg(
  128,
  128,
  `<rect width="128" height="128" rx="16" fill="#26315f"/><rect x="49" y="38" width="30" height="50" rx="6" fill="#f4c26b"/>
  <path d="M54 38 Q64 22 74 38" stroke="#f4e6c2" stroke-width="4" fill="none"/>`
);

/** A landscape logo on clear glass. The row supplies the only background. */
export const harborLogo = svg(
  480,
  180,
  `<g fill="none" stroke="#f4c26b" stroke-width="4" stroke-linecap="round">
    <path d="M37 64V48a17 17 0 0 1 34 0v16M25 67h58M31 78l6 52h34l6-52M29 142h50"/>
    <path d="M54 15V6M20 33l-9-9M88 33l9-9M11 92H3M105 92h-8"/>
  </g>
  <path fill="#f4c26b" d="M54 85q-22 35 0 35t0-35Z"/>
  <g fill="#f4e6c2" font-family="Georgia, serif" text-anchor="middle">
    <text x="298" y="77" font-size="67">Les Heures</text>
    <text x="298" y="148" font-style="italic" font-size="84">claires</text>
  </g>`
);

/** A wordmark wider than tall, as a writer would upload a logo. */
export const wordmarkLogo = svg(
  512,
  128,
  `<text x="256" y="96" text-anchor="middle" font-family="Georgia, serif" font-size="96" fill="#f4e6c2">Salt &amp; Ash</text>`
);

/** When the stories' browser read the projects. */
export const now = new Date("2026-11-08T12:00:00Z");

const hour = 3_600_000;
const day = 24 * hour;

export const harbor: ProjectRow = {
  id: "019a5f2e-0000-7000-8000-000000000001",
  title: "Les Heures claires",
  premise: "Marie attend un homme qui ne viendra pas, dans un port où les phares ne s’éteignent jamais.",
  language: Language.Fr,
  genres: ["drama", "historical"],
  tags: ["roman-maritime", "années-50"],
  createdAt: new Date(now.getTime() - 40 * day),
  editedAt: new Date(now.getTime() - 5 * 60_000),
  logo: harborLogo,
};

export const cartographer: ProjectRow = {
  id: "019a5f2e-0000-7000-8000-000000000002",
  title: "The Cartographer of Unmapped Afternoons and Other Slow Departures",
  premise:
    "A mapmaker who only draws places that no longer exist is hired to chart a town that has not been built yet, and finds her own name already on its streets.",
  language: Language.En,
  genres: ["magicalRealism", "mystery"],
  tags: ["slow-burn"],
  createdAt: new Date(now.getTime() - 9 * day),
  editedAt: new Date(now.getTime() - 3 * hour),
};

export const salt: ProjectRow = {
  id: "019a5f2e-0000-7000-8000-000000000003",
  title: "Salt",
  premise: "",
  language: Language.En,
  genres: [],
  tags: [],
  createdAt: new Date(now.getTime() - 400 * day),
  editedAt: new Date(now.getTime() - 2 * day),
  logo: wordmarkLogo,
};

export const notebooks: ProjectRow = {
  id: "019a5f2e-0000-7000-8000-000000000004",
  title: "Carnets du sixième étage",
  premise: "Un immeuble, six étages, une seule nuit de panne.",
  language: Language.Fr,
  genres: ["psychological"],
  tags: ["huis-clos"],
  createdAt: new Date(now.getTime() - 70 * day),
  editedAt: new Date(now.getTime() - 21 * day),
};

/** The writer's projects, most recently edited first. */
export const projects: ProjectRow[] = [harbor, cartographer, salt, notebooks];

/** As many projects as `count`, each a copy of the harbor under its own ID, edited a minute apart. */
export function manyProjects(count: number): ProjectRow[] {
  return Array.from({ length: count }, (_, index) => ({
    ...harbor,
    id: harbor.id.slice(0, -3) + String(index).padStart(3, "0"),
    editedAt: new Date(harbor.editedAt.getTime() - index * 60_000),
  }));
}

/** A portrait, an extra-wide wordmark, a missing logo and a typical landscape logo in one list. */
export const logoShapes: ProjectRow[] = [
  harbor,
  {
    ...cartographer,
    logo: svg(
      1024,
      64,
      `<text x="512" y="46" text-anchor="middle" fill="#ecdcbd" font-family="Georgia, serif" font-size="39" letter-spacing="2">THE CARTOGRAPHER OF UNMAPPED AFTERNOONS</text>`
    ),
  },
  { ...salt, logo: undefined },
  {
    ...notebooks,
    logo: svg(
      32,
      128,
      `<rect x="1" y="1" width="30" height="126" rx="3" fill="#273c53" stroke="#eec58a" stroke-width="2"/>
      <path d="M5 10h22M5 16h22M5 112h22M5 118h22" stroke="#eec58a" stroke-width="2"/>
      <text x="16" y="71" text-anchor="middle" fill="#ffdfaa" font-family="Georgia, serif" font-size="20">VI</text>`
    ),
  },
];

/** Fifty station reports fill the 20,000-character premise, including the paragraph breaks. */
const reports = Array.from({ length: 50 }, (_, index) => {
  const station = String(index + 1).padStart(2, "0");
  const ending = index === 49 ? "At dusk the lamp burns again." : "The foghorn calls her home.";
  return `Station ${station}. At dawn the tide turns and the lighthouse goes dark. When the fog clears, the whole headland has vanished. Its keeper still sends a weather report every morning. A retired surveyor finds the tower on a map of her childhood village, two hundred miles from the sea. She packs her father’s logbooks and sets out to follow a coastline that nobody else remembers. ${ending}`;
});

/** A project at the title, premise, genre and tag limits, with the widest and tallest Studio upload. */
export const longest: ProjectRow = {
  id: "019a5f2e-0000-7000-8000-000000000005",
  title: "A Treatise on the Slow Disappearance of Lighthouses Along the Northern Coastline",
  premise: reports.join("\n\n"),
  logo: svg(
    1024,
    128,
    `<text x="512" y="94" text-anchor="middle" fill="#f4e6c2" font-family="Georgia, serif" font-size="88" letter-spacing="4">NORTHERN COAST</text>`
  ),
  language: Language.En,
  genres: [
    "postApocalyptic",
    "alternateHistory",
    "actionAdventure",
    "magicalRealism",
    "scienceFiction",
    "philosophical",
    "psychological",
    "comingOfAge",
    "sliceOfLife",
    "historical",
  ],
  tags: [
    "coastal-weather-stations",
    "unreliable-cartographers",
    "abandoned-weather-towers",
    "northern-coastal-legends",
    "untranslated-field-notes",
    "intergenerational-memory",
    "lighthouse-keepers-diary",
    "inherited-family-secrets",
    "archives-and-manuscripts",
    "forgotten-shipping-lanes",
  ],
  createdAt: new Date(now.getTime() - 3 * day),
  editedAt: new Date(now.getTime() - 30 * 60_000),
};

/** A logo chosen in the dialog, waiting for the project to save. */
export const chosenLogo: LogoDraft = { status: "chosen", file: new File([], "lantern.png"), src: harborLogo };

/** The dialog opened on a new project. */
export function newProjectEditor(change: Partial<ProjectEditor> = {}): ProjectEditor {
  return {
    savedID: null,
    logo: { status: "empty" },
    readingLogo: false,
    logoRefusal: null,
    saving: false,
    failure: null,
    ...change,
  };
}

/**
 * A projects controller that renders one fixed state and reports every request to `spy`. Without a query, every
 * project of the model matches, in the model's order.
 */
export function fixedProjectsController(
  state: Partial<ProjectsControllerState>,
  spy: (request: string, ...args: unknown[]) => void = () => {},
  controls: {
    genres?: readonly string[];
    genreQuery?: string;
    tags?: readonly string[];
    languageOpen?: boolean;
    sortSelectOpen?: boolean;
  } = {}
): ProjectsController {
  const languageSelect: SelectController<Language> = {
    state: { open: controls.languageOpen ?? false, value: Language.En },
    open: () => spy("languageSelect.open"),
    close: () => spy("languageSelect.close"),
    toggle: () => spy("languageSelect.toggle"),
    select: (value) => spy("languageSelect.select", value),
  };
  const sortSelect: SelectController<ProjectSort> = {
    state: { open: controls.sortSelectOpen ?? false, value: state.sort ?? DEFAULT_PROJECT_SORT },
    open: () => spy("sortSelect.open"),
    close: () => spy("sortSelect.close"),
    toggle: () => spy("sortSelect.toggle"),
    select: (value) => spy("sortSelect.select", value),
  };
  const projects = state.model?.status === "ready" ? state.model.projects : [];

  return {
    state: {
      model: { status: "starting" },
      editor: null,
      retryHref: "/projects",
      expandedIDs: [],
      query: "",
      sort: DEFAULT_PROJECT_SORT,
      matched: projects.length,
      visible: projects,
      more: false,
      ...state,
    },
    editorDialog: {
      state: { open: Boolean(state.editor) },
      open: () => spy("editorDialog.open"),
      close: () => spy("editorDialog.close"),
      toggle: () => spy("editorDialog.toggle"),
    },
    languageSelect,
    genreChips: {
      state: { value: controls.genres ?? [], query: controls.genreQuery ?? "", open: false },
      setValue: (value) => spy("genreChips.setValue", value),
      setQuery: (query) => spy("genreChips.setQuery", query),
      open: () => spy("genreChips.open"),
      close: () => spy("genreChips.close"),
      toggle: () => spy("genreChips.toggle"),
    },
    tagInput: {
      state: { tags: controls.tags ?? [] },
      add: (text) => (spy("tagInput.add", text), true),
      remove: (index) => spy("tagInput.remove", index),
    },
    sortSelect,
    loadMore: () => spy("loadMore"),
    search: (query) => spy("search", query),
    toggleDetails: (id) => spy("toggleDetails", id),
    create: () => spy("create"),
    chooseLogo: async (file) => spy("chooseLogo", file),
    removeLogo: () => spy("removeLogo"),
    save: async (form) => spy("save", form),
  };
}
