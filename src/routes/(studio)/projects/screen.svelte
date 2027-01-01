<!--
@component
The writer's projects in reading order. A phone keeps search and creation within thumb reach.
-->
<script lang="ts">
  import type { ProjectsController } from "./controller.svelte";
  import { genreFamilies, genreNames } from "./genres";
  import ProjectDialog from "./project-dialog.svelte";
  import ProjectRow from "./project-row.svelte";

  import { getI18nContext } from "@a-novel-kit/nodelib-i18n/svelte";
  import studioBanner from "@a-novel-kit/ui-images/files/banner/160h/studio-banner.png";
  import {
    Badge,
    Button,
    Card,
    Container,
    EmptyState,
    IconButton,
    Input,
    Link,
    PageHeader,
    Select,
    Spinner,
    StatusState,
    StickyBar,
    VisuallyHidden,
    useMessages,
  } from "@a-novel-kit/uikit";

  import { Plus, Search } from "@lucide/svelte";

  let { controller }: { controller: ProjectsController } = $props();
  const { t } = getI18nContext();
  // uikit ships the page states' "Reload page"; a name other than `t` keeps its key out of the app's catalog.
  const uikitText = useMessages().t;
  const families = $derived(genreFamilies(t));
  const genres = $derived(genreNames(families));
  const model = $derived(controller.state.model);
  const listing = $derived(model.status === "ready" && model.projects.length > 0 ? model : null);
  const results = $derived(
    controller.state.query.trim() ? t("projects.results", { count: controller.state.matched }) : null
  );

  // The next page shows while the end of the list is half a screen away. Each page brings a new loader, which the
  // observer reports at once, so a screen tall enough for several pages fills up.
  function watchEnd(element: HTMLElement) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) controller.loadMore();
      },
      { rootMargin: "0px 0px 50% 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }

  const sortOptions = $derived([
    { value: "editedAt-descending", label: t("projects.sort.recentEdits") },
    { value: "editedAt-ascending", label: t("projects.sort.oldEdits") },
    { value: "createdAt-descending", label: t("projects.sort.newest") },
    { value: "createdAt-ascending", label: t("projects.sort.oldest") },
    { value: "title-ascending", label: t("projects.sort.titleAZ") },
    { value: "title-descending", label: t("projects.sort.titleZA") },
  ] as const);

  // The bookmark belongs to the whole library, even when the search hides its latest project.
  const latest = $derived(
    listing && listing.projects.length > 1
      ? listing.projects.reduce((a, b) => (a.editedAt >= b.editedAt ? a : b))
      : null
  );

  let screen: HTMLDivElement;
  function clearSearch() {
    controller.search("");
    // Only one of the two sticky bars shows a search at this width.
    for (const input of screen.querySelectorAll<HTMLInputElement>('input[type="search"]')) {
      if (input.getClientRects().length) input.focus();
    }
  }
</script>

{#snippet newProject(label: string)}
  <Button onclick={controller.create}>
    <Plus size="var(--icon-size-sm)" aria-hidden="true" />
    {label}
  </Button>
{/snippet}

{#snippet searchField(placeholder: string)}
  <search class="search">
    <Input
      type="search"
      aria-label={t("projects.search.label")}
      {placeholder}
      value={controller.state.query}
      oninput={(event) => controller.search(event.currentTarget.value)}
    >
      {#snippet startAdornment()}<Search size="var(--icon-size-sm)" aria-hidden="true" />{/snippet}
      {#snippet endAdornment()}
        {#if results}<span class="matches" aria-hidden="true">{results}</span>{/if}
      {/snippet}
    </Input>
  </search>
{/snippet}

<div bind:this={screen} class="projects-screen">
  {#if listing}
    <StickyBar edge="start" bleed>
      <Container size="md" gutter={false}>
        <div class="header">
          <div class="title">
            <PageHeader title={t("projects.title")} />
            <Badge aria-hidden="true">{listing.projects.length}</Badge>
            <VisuallyHidden role="status"
              >{results ?? t("projects.count", { count: listing.projects.length })}</VisuallyHidden
            >
          </div>
          <div class="finder">
            {@render searchField(t("projects.search.placeholder"))}
            <div class="sort">
              <Select aria-label={t("projects.sort.by")} options={sortOptions} controller={controller.sortSelect} />
            </div>
            <div class="create">{@render newProject(t("projects.new"))}</div>
          </div>
        </div>
      </Container>
    </StickyBar>

    {#if controller.state.matched === 0}
      <div class="state">
        <StatusState tone="info" role="presentation" title={t("projects.search.noMatch")} headingLevel={2}>
          {#snippet actions()}
            <Button tone="neutral" variant="outline" onclick={clearSearch}>{t("projects.search.clear")}</Button>
          {/snippet}
        </StatusState>
      </div>
    {:else}
      <Container size="md" gutter={false}>
        <div class="library">
          <Card padding="none">
            <ul class="rows">
              {#each controller.state.visible as project (project.id)}
                <li>
                  <ProjectRow
                    {project}
                    now={listing.now}
                    {genres}
                    latest={project.id === latest?.id}
                    expanded={controller.state.expandedIDs.includes(project.id)}
                    ontoggle={() => controller.toggleDetails(project.id)}
                  />
                </li>
              {/each}
            </ul>
          </Card>
        </div>
        {#if controller.state.more}
          {#key controller.state.visible.length}
            <div class="loader" {@attach watchEnd}>
              <Spinner label={t("projects.loadingMore")} />
            </div>
          {/key}
        {/if}
      </Container>
    {/if}

    <div class="phone-bar">
      <StickyBar edge="end" bleed>
        <div class="phone-actions">
          {@render searchField(t("projects.search.label"))}
          <IconButton label={t("projects.new")} onclick={controller.create}>
            <Plus size="var(--icon-size-sm)" aria-hidden="true" />
          </IconButton>
        </div>
      </StickyBar>
    </div>
  {:else}
    <Container size="md" gutter={false}><PageHeader title={t("projects.title")} /></Container>

    <div class="state">
      {#if model.status === "starting"}
        <noscript>
          <StatusState
            tone="warning"
            title={t("projects.noScript.title")}
            description={t("projects.noScript.description")}
            headingLevel={2}
          />
        </noscript>
      {:else if model.status === "loading"}
        <StatusState tone="loading" title={t("projects.loading")} headingLevel={2} />
      {:else if model.status === "ready"}
        <EmptyState title={t("projects.empty.title")} description={t("projects.empty.description")}>
          {#snippet illustration()}
            <img class="illustration" src={studioBanner} width="269" height="64" alt="" />
          {/snippet}
          {#snippet actions()}{@render newProject(t("projects.empty.action"))}{/snippet}
        </EmptyState>
      {:else}
        <StatusState
          tone={model.status === "rate-limited" ? "warning" : "error"}
          title={t("projects.unavailable.title")}
          description={model.status === "rate-limited"
            ? t("projects.unavailable.rateLimited")
            : t("projects.unavailable.description")}
          headingLevel={2}
        >
          {#snippet actions()}
            <Link href={controller.state.retryHref} data-sveltekit-reload>{uikitText("access.retry")}</Link>
          {/snippet}
        </StatusState>
      {/if}
    </div>
  {/if}
</div>

{#if controller.state.editor}
  <ProjectDialog {controller} editor={controller.state.editor} {families} />
{/if}

<style>
  .projects-screen {
    display: grid;
    grid-template-rows: auto 1fr;
    grid-template-columns: minmax(0, 1fr);
    box-sizing: border-box;
    container: projects / inline-size;
    padding-inline: var(--layout-gutter);
    min-block-size: calc(100dvb - var(--shell-sticky-top, 0px));
  }

  .state,
  .loader {
    display: grid;
    place-items: center;
    padding-block: var(--space-6);
  }

  .illustration {
    max-inline-size: 100%;
    block-size: auto;
  }

  .header,
  .title,
  .finder,
  .phone-actions {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .header {
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--space-8);
  }

  .matches {
    color: var(--color-text-accent);
    font: var(--text-meta);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .finder {
    flex: 1 1 auto;
    flex-wrap: wrap;
    justify-content: flex-end;
    min-inline-size: 0;
  }

  .search {
    flex: 1 1 calc(var(--layout-sidebar-min) * var(--ratio-major));
    min-inline-size: 0;
  }

  .sort {
    inline-size: calc(var(--layout-sidebar-min) * var(--ratio-density));
    max-inline-size: 100%;
  }

  .library {
    padding-block: var(--space-4) var(--space-12);
  }

  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rows > li + li {
    border-block-start: var(--border-width-thin) solid var(--color-border-divider);
  }

  .phone-bar {
    display: none;
  }

  .phone-actions {
    padding-block: var(--space-3);
  }

  /* Measure the space left by the navigation rail. Keep all three header controls together. */
  @container projects (width < 52rem) {
    .header {
      column-gap: var(--space-3);
    }

    .finder {
      flex: 1 1 0;
    }

    .finder .search,
    .create {
      display: none;
    }

    .phone-bar {
      display: contents;
    }

    .library {
      padding-block-end: var(--space-1);
    }
  }
</style>
