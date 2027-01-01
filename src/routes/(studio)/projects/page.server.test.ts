import { requireAuthorization } from "#lib/server/auth/authorization.js";
import { getNarrativeEngine } from "#lib/server/narrative-engine/context.js";

import { actions, load } from "./+page.server";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError } from "@a-novel-kit/nodelib-browser/http";
import {
  Language,
  NarrativeEngineApi,
  type Project,
  projectCreate,
  projectLogoDelete,
  projectLogoUpdate,
  projectUpdate,
} from "@a-novel/service-narrative-engine-rest";

import { redirect } from "@sveltejs/kit";

vi.mock("#lib/server/auth/authorization.js");
vi.mock("#lib/server/narrative-engine/context.js");
vi.mock("@a-novel/service-narrative-engine-rest", { spy: true });

type LoadEvent = Parameters<typeof load>[0];
type ActionEvent = Parameters<typeof actions.save>[0];

const api = new NarrativeEngineApi("https://narrative-engine.test");
const projectID = "019a5f2e-0000-7000-8000-000000000001";
const logoChecksum = "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

const project: Project = {
  id: projectID,
  title: "Les Heures claires",
  premise: "Marie attend un homme qui ne viendra pas.",
  language: Language.Fr,
  genres: ["drama"],
  tags: ["Roman maritime"],
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  editedAt: new Date("2026-11-08T10:00:00Z"),
  logoChecksum,
};

/** The project as its creation returns it, without a logo. Only version 1 of the engine's client reads the layers. */
const created = { ...project, logoChecksum: undefined, layers: [] };

/** The project as the save returns it, for the browser database to take. */
const stored = {
  id: projectID,
  title: project.title,
  premise: project.premise,
  language: project.language,
  genres: project.genres,
  tags: project.tags,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
  editedAt: project.editedAt,
  logoChecksum,
};

function loadEvent(status: "anonymous" | "authenticated" | "error", cookies: Record<string, string> = {}): LoadEvent {
  return {
    parent: async () => ({ session: { status } }),
    cookies: { get: (name: string) => cookies[name] },
    url: new URL("https://studio.test/projects?view=grid"),
  } as unknown as LoadEvent;
}

function saveEvent(fields: Record<string, string | File>): ActionEvent {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  const request = new Request("https://studio.test/projects?/save", { method: "POST", body: form });
  return { request } as unknown as ActionEvent;
}

const logo = new File([new Uint8Array([1, 2, 3])], "logo", { type: "image/webp" });
const fields = { title: "  Les Heures claires  ", premise: "Marie attend.", language: "fr" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getNarrativeEngine).mockReturnValue(api);
  vi.mocked(requireAuthorization).mockResolvedValue({
    session: { accessToken: "fixture-access" },
  } as Awaited<ReturnType<typeof requireAuthorization>>);
});

describe("projects page load", () => {
  it("sends a visitor without an account straight to the sign-in, back to this page", async () => {
    await expect(load(loadEvent("anonymous"))).rejects.toMatchObject({
      status: 307,
      location: "/auth/sign-in?returnTo=%2Fprojects%3Fview%3Dgrid",
    });
  });

  it.each(["authenticated", "error"] as const)(
    "reads only the columns and the sort for a session %s, and leaves the projects to the browser",
    async (status) => {
      await expect(load(loadEvent(status))).resolves.toEqual({
        columns: 1,
        sort: { field: "editedAt", order: "descending" },
      });
      expect(requireAuthorization).not.toHaveBeenCalled();
      expect(getNarrativeEngine).not.toHaveBeenCalled();
    }
  );

  it("renders the columns and the sort the writer chose from the start", async () => {
    const cookies = { "project-columns": "2", "project-sort": "title-descending" };

    await expect(load(loadEvent("authenticated", cookies))).resolves.toEqual({
      columns: 2,
      sort: { field: "title", order: "descending" },
    });
  });
});

describe("projects save action", () => {
  it("refuses invalid fields before checking the session", async () => {
    const result = await actions.save(saveEvent({ title: "   ", premise: "", language: "de" }));

    expect(result).toMatchObject({
      status: 400,
      data: {
        save: {
          status: "invalid",
          issues: [
            { field: "title", code: "required" },
            { field: "language", code: "required" },
          ],
        },
      },
    });
    expect(requireAuthorization).not.toHaveBeenCalled();
  });

  it("creates a project, then sets the logo the dialog chose, and returns the project with its logo", async () => {
    vi.mocked(projectCreate).mockResolvedValue(created);
    vi.mocked(projectLogoUpdate).mockResolvedValue(project);

    await expect(actions.save(saveEvent({ ...fields, logo }))).resolves.toEqual({
      save: { status: "saved", project: stored },
    });
    expect(projectCreate).toHaveBeenCalledExactlyOnceWith(api, "fixture-access", {
      title: "Les Heures claires",
      premise: "Marie attend.",
      language: Language.Fr,
      genres: [],
      tags: [],
    });
    expect(projectLogoUpdate).toHaveBeenCalledExactlyOnceWith(api, "fixture-access", { projectID }, expect.any(File));
  });

  it("returns a project as it saved, without a logo the dialog chose to remove", async () => {
    vi.mocked(projectUpdate).mockResolvedValue(project);
    vi.mocked(projectLogoDelete).mockResolvedValue({ ...project, logoChecksum: undefined });

    await expect(actions.save(saveEvent({ ...fields, id: projectID, "logo-removed": "true" }))).resolves.toEqual({
      save: { status: "saved", project: { ...stored, logoChecksum: undefined } },
    });
    expect(projectUpdate).toHaveBeenCalledExactlyOnceWith(api, "fixture-access", {
      id: projectID,
      title: "Les Heures claires",
      premise: "Marie attend.",
      language: Language.Fr,
      genres: [],
      tags: [],
    });
    expect(projectLogoDelete).toHaveBeenCalledExactlyOnceWith(api, "fixture-access", {
      projectID,
    });
  });

  it.each([
    [
      "a full account",
      {},
      () => vi.mocked(projectCreate).mockRejectedValue(new HttpError(409, "full")),
      409,
      "projectsFull",
    ],
    [
      "a project gone",
      { id: projectID },
      () => vi.mocked(projectUpdate).mockRejectedValue(new HttpError(404, "not found")),
      404,
      "notFound",
    ],
    [
      "a rate limit",
      {},
      () => vi.mocked(projectCreate).mockRejectedValue(new HttpError(429, "slow down")),
      429,
      "tooManyAttempts",
    ],
    [
      "an outage",
      {},
      () => vi.mocked(projectCreate).mockRejectedValue(new Error("private detail")),
      503,
      "serviceUnavailable",
    ],
  ] as const)("fails the save on %s", async (_, extra, arrange, status, feedback) => {
    arrange();

    const result = await actions.save(saveEvent({ ...fields, ...extra }));

    expect(result).toEqual({ status, data: { save: { status: "failed", feedback } } });
    expect(JSON.stringify(result)).not.toContain("private detail");
  });

  it.each([
    ["the rule it broke", new HttpError(422, "refused", { reason: "dimensions" }), "dimensions"],
    ["its size", new HttpError(422, "refused", { reason: "size" }), "tooLarge"],
    ["unreadable without a reason", new HttpError(422, "refused"), "format"],
  ] as const)("names a refused logo by %s, on the project the save created", async (_, error, refusal) => {
    vi.mocked(projectCreate).mockResolvedValue(created);
    vi.mocked(projectLogoUpdate).mockRejectedValue(error);

    await expect(actions.save(saveEvent({ ...fields, logo }))).resolves.toEqual({
      status: 422,
      data: { save: { status: "logo-refused", project: { ...stored, logoChecksum: undefined }, refusal } },
    });
  });

  it("keeps the created project when its logo meets an outage", async () => {
    vi.mocked(projectCreate).mockResolvedValue(created);
    vi.mocked(projectLogoUpdate).mockRejectedValue(new HttpError(503, "down"));

    await expect(actions.save(saveEvent({ ...fields, logo }))).resolves.toEqual({
      status: 503,
      data: {
        save: { status: "failed", feedback: "serviceUnavailable", project: { ...stored, logoChecksum: undefined } },
      },
    });
  });

  it("lets the save stand for a project deleted before its logo could go", async () => {
    vi.mocked(projectUpdate).mockResolvedValue(project);
    vi.mocked(projectLogoDelete).mockRejectedValue(new HttpError(404, "project not found"));

    await expect(actions.save(saveEvent({ ...fields, id: projectID, "logo-removed": "true" }))).resolves.toEqual({
      save: { status: "saved", project: { ...stored, logoChecksum: undefined } },
    });
  });

  it("lets an ended session sign in again", async () => {
    vi.mocked(requireAuthorization).mockImplementation(() => redirect(303, "/auth/sign-in?returnTo=%2Fprojects"));

    await expect(actions.save(saveEvent(fields))).rejects.toMatchObject({ status: 303 });
    expect(projectCreate).not.toHaveBeenCalled();
  });
});
