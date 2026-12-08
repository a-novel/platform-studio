# Contributing to platform-studio

Studio is Agora's browser application for writers, where they build and manage their stories,
starting from the list of their projects. People sign in on the account platform, and Studio's
server completes each sign-in with the authentication service, as every client platform does.

The [README](./README.md) covers deploying Studio, and the
[developer guide](https://a-novel-kit.github.io/stack/) sets up the workspace and its shared
commands.

Every platform shares one architecture: where code goes, how a screen is built, the server and
session rules, copy and translations, and the test suites. Read
[Platforms](https://a-novel-kit.github.io/stack/architecture/platforms) before you change Studio.
The [published Storybook](https://a-novel.github.io/platform-studio/) shows every screen state.

## Where code goes

| What you see                                    | Where it lives                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------- |
| A page, as `/privacy`                           | `src/routes/(studio)/privacy/+page.svelte`, which only wires the screen      |
| What it renders, and its state                  | `screen.svelte` and `controller.svelte.ts` beside it                         |
| What it loads and the forms it submits          | `+page.server.ts` beside it                                                  |
| The Studio shell around every page              | `src/routes/(studio)`: its layout, screen, controller and their helpers      |
| The home page, `/projects`                      | `src/routes/(studio)/projects`. `src/routes/+server.ts` redirects `/` there  |
| The browser's copy of the projects              | `src/lib/client/projects`, kept current through `(studio)/projects/sync`     |
| The error page                                  | `src/routes/+error.svelte` and `error-screen.svelte`                         |
| Sign-in, callback and logout                    | `src/routes/auth`, with the shared sign-in protocol in `sign-in.server.ts`   |
| The page a failed sign-in lands on              | `src/routes/(studio)/auth/sign-in/failed`                                    |
| Health probes                                   | `src/routes/ping`, `src/routes/healthcheck`                                  |
| Components several routes render                | `src/lib/ui`                                                                 |
| Shared pure logic: URL codecs, return addresses | `src/lib/application`                                                        |
| Shared browser adapters: telemetry              | `src/lib/client`                                                             |
| Session, service calls, downtime                | `src/lib/server`                                                             |
| Configuration                                   | `src/env.ts`, `src/lib/server/runtime-config.ts`                             |
| Locale per request, tracing                     | `src/hooks.server.ts`, `src/instrumentation.server.ts`                       |
| Copy                                            | `src/lib/i18n/locales/*/common.yaml`, under the key of the screen showing it |
| A journey across pages                          | `tests/e2e`                                                                  |

## A locked workspace

Studio is locked whole. Its home is `/projects`, and only the privacy page and the page a failed
sign-in lands on stay open without an account. A protected route calls `requireAuthorization`
(`src/lib/server/auth/authorization.ts`) in each of its loads and actions, and wraps its screen in
uikit's `ProtectedPage`.

## The projects list

`/projects` renders the writer's projects from a copy the browser keeps in IndexedDB. The server
names each account's database after a SHA-256 of its user ID, which the browser never receives, and
Studio deletes every other account's database, or every one for a signed-out visitor. Each part of a
project (its fields, its edits and its logo) has a sweep that keeps the copy current through the
relays under `src/routes/(studio)/projects/sync`. One tab runs each sweep, under a Web Lock, and
tells the other tabs to read the database again through a BroadcastChannel.

## End-to-end journeys

The journeys run the production build against the disposable services of `builds/compose.e2e.yaml`,
and create accounts from real invitation emails. The stack runs the account platform, where the
journeys sign in, and a service-token issuer that lets the authentication service tell Studio apart.
They also replay the essential forms with JavaScript disabled. One case stops the authentication
container to simulate an outage, so the suite runs one worker at a time.

Install the browser once, then run the suite. It needs ports 4173 to 4175, 4180, 14100 to 14105, and
14825 free. With Docker Compose, omit `E2E_CONTAINER_ENGINE`.

```bash
pnpm exec playwright install --with-deps chromium
E2E_CONTAINER_ENGINE=podman pnpm test:e2e
```

A page load that fails with `net::ERR_NETWORK_CHANGED`, a second or two after a journey restarted a
compose service, is not a flake to rerun. The restart gave the container a new host interface, which
makes Chromium abort the load. Make that service join a holder's network, as `authentication` joins
the `authentication-network` pause container.

## Screenshot review

The required `test-browser` check compares checkpoint screenshots against the master reference. Its
job summary links a private batch of the run's evidence, such as the HTML report and the screenshot
diffs. Extract the batch, then open its report:

```bash
pnpm exec playwright show-report playwright-report
```

Evidence lives under `studio/ci/references` and `studio/ci/results` in the
[**CI - Platform** Shared Drive](https://drive.google.com/drive/folders/0AIAPDK2TwJK7Uk9PVA). The
master reference is kept indefinitely, and each branch keeps its latest batch until it merges or is
deleted. Infra provisions the
[CI identities](https://github.com/a-novel/infra/blob/master/docs/architecture.md#identities) that
read and write the evidence, and the
[shared adoption guide](https://github.com/a-novel-kit/workflows/blob/master/docs/migrations/v1.33.0.md)
sets up the folders.

Name each checkpoint after its screen with a fixed string. A name derived from copy changes with the
copy, and the comparison then reports a removed screenshot instead of a reviewable diff.

When a visual change is intentional, review the diffs, then have a maintainer with write access apply
the `allow-screenshot-change` label. The label approves the current commit only, so a push removes it.
Apply it again once the new commit's diffs are reviewed. Functional failures and upload errors stay
blocking.

The label counts only on a pull request into `master`. On a pull request stacked on another, it does
nothing, and `test-browser` stays red whatever the diffs show. Review the diffs and apply the label
once GitHub retargets the pull request to `master` after its parent merges: its references then hold
the parent's changes.

To compare locally, extract `snapshots/` from the master reference archive into `.visual/snapshots`.
Another OS, browser, or font set renders differently. Run the browser in the Playwright image of the
pinned version, and keep the suite and its services on the host:

```bash
PLAYWRIGHT_VERSION="$(node -p 'require("playwright/package.json").version')"
podman run --detach --rm --name studio-playwright --network host --init \
  --volume "$PWD:$PWD:z" --workdir "$PWD" \
  "mcr.microsoft.com/playwright:v$PLAYWRIGHT_VERSION-noble" \
  node node_modules/playwright/cli.js run-server --port 3123 --host 127.0.0.1
PW_TEST_CONNECT_WS_ENDPOINT=ws://127.0.0.1:3123/ PLAYWRIGHT_SNAPSHOT_DIR=.visual/snapshots \
  E2E_CONTAINER_ENGINE=podman pnpm test:e2e --update-snapshots=none
podman stop studio-playwright
```

## Code license

The copyrightable source code that the Licensor owns in this repository is released under [RPL-1.5](LICENSE). [NOTICE.md](NOTICE.md) names the Licensor and holds the License Notice and the licensing history.

## Contributor agreement

Before submitting a contribution for inclusion in an official A-Novel repository, review the [Contributor License Agreement](CLA.md). The Project Owner may require a signed individual or corporate agreement before accepting the contribution. A pull request, a checkbox or a signed-off commit does not replace that signature.

If you developed the contribution for an employer or a client, or it includes third-party material, make sure you may grant the rights in the agreement, and disclose any third-party license terms.

The agreement gives the Project Owner additional rights over accepted contributions, including proprietary relicensing where lawful. It changes neither the RPL-1.5 license of public releases nor anything for the maintainers of independent forks who have not signed it.

## Submitting changes

1. Open an issue or pull request describing the proposed change.
2. Identify any incorporated third-party material and its license notices.
3. When asked, sign the agreement and identify your GitHub account, the repository and the pull request or commit it covers.
4. Keep existing copyright and license notices intact.

The Project Owner records signatures and matches them to accepted pull requests or commits. GitHub neither executes nor validates the agreement.

## Questions?

[Open an issue](https://github.com/a-novel/platform-studio/issues) and include the relevant logs and
environment details.
