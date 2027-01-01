<!--
@component
A project preview with the last edit and writing language. Expanding reveals the full text, both dates and every label.
-->
<script lang="ts">
  import { localeNames } from "#lib/i18n/config.js";

  import type { ProjectRow } from "./controller.svelte";
  import { projectTime } from "./dates";

  import { getI18nContext } from "@a-novel-kit/nodelib-i18n/svelte";
  import { Badge, Flag, PanelHeader, VisuallyHidden } from "@a-novel-kit/uikit";

  import { CalendarDays, ChevronDown, Clock } from "@lucide/svelte";

  let {
    project,
    now,
    genres,
    expanded,
    ontoggle,
  }: {
    project: ProjectRow;
    now: Date;
    genres: Record<string, string>;
    expanded: boolean;
    ontoggle: () => void;
  } = $props();
  const i18n = getI18nContext();
  const { t } = i18n;
  const id = $props.id();
  let failedLogo = $state<string>();
  const logo = $derived(project.logo !== failedLogo ? project.logo : undefined);
  const genreLabels = $derived(expanded ? project.genres : project.genres.slice(0, 2));
  const tagLabels = $derived(expanded ? project.tags : project.tags.slice(0, 2));
  const labelCount = $derived(project.genres.length + project.tags.length);
  const remaining = $derived(labelCount - genreLabels.length - tagLabels.length);
  const edited = $derived(projectTime(project.editedAt, now, i18n));
  const created = $derived(projectTime(project.createdAt, now, i18n));
</script>

<article class={{ expanded }} aria-labelledby="{id}-title">
  {#if logo}
    <img class="art" src={logo} alt="" loading="lazy" decoding="async" onerror={() => (failedLogo = logo)} />
  {/if}

  <div class="heading">
    <PanelHeader titleId="{id}-title">
      {#snippet title()}<span class="title" lang={project.language} dir="auto">{project.title}</span>{/snippet}
    </PanelHeader>
  </div>

  <button
    type="button"
    class="toggle"
    aria-label={t("projects.row.details", { title: project.title })}
    aria-expanded={expanded}
    aria-controls="{id}-details"
    onclick={ontoggle}
  >
    <span class="chevron"><ChevronDown size="var(--icon-size-sm)" aria-hidden="true" /></span>
  </button>

  <div class="facts">
    <time datetime={project.editedAt.toISOString()}>
      <Clock size="var(--icon-size-sm)" aria-hidden="true" />
      <VisuallyHidden>{t("projects.row.edited")}</VisuallyHidden>
      {edited}
    </time>
    <time class="created" datetime={project.createdAt.toISOString()}>
      <CalendarDays size="var(--icon-size-sm)" aria-hidden="true" />
      <VisuallyHidden>{t("projects.row.created")}</VisuallyHidden>
      {created}
    </time>
    <span class="language" lang={project.language}>
      <span aria-hidden="true">{localeNames[project.language]}</span>
      <Flag locale={project.language} label={localeNames[project.language]} />
    </span>
  </div>

  <div id="{id}-details" class="details">
    {#if project.premise}
      <p lang={project.language} dir="auto">{project.premise}</p>
    {/if}
    {#if genreLabels.length || tagLabels.length}
      <ul class="labels">
        {#each genreLabels as genre (genre)}
          <li><Badge tone="accent">{genres[genre] ?? genre}</Badge></li>
        {/each}
        {#each tagLabels as tag (tag)}
          <li><Badge>{tag}</Badge></li>
        {/each}
        {#if remaining}<li class="more">+{remaining}</li>{/if}
        {#if !expanded && labelCount > 2}<li class="more compact">+{labelCount - 2}</li>{/if}
      </ul>
    {/if}
  </div>
</article>

<style>
  article {
    --art-width: clamp(var(--size-24), 24cqi, var(--layout-sidebar-min));
    --art-height: clamp(var(--size-12), 10cqi, var(--size-20));

    display: grid;
    position: relative;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "heading toggle"
      "facts facts"
      "details details";
    column-gap: var(--space-4);
    align-items: center;
    transition: background-color var(--motion-state);
    padding: var(--space-6);
  }

  .art {
    display: none;
    grid-area: art;
    inline-size: 100%;
    block-size: var(--art-height);
    object-fit: contain;
  }

  .heading {
    display: grid;
    grid-area: heading;
    min-inline-size: 0;
  }

  /* One native button reaches the entire preview. Bring opened text above its target for selection. */
  .toggle {
    display: grid;
    grid-area: toggle;
    place-items: center;
    cursor: pointer;
    margin: 0;
    border: 0;
    background: transparent;
    padding: 0;
    scroll-margin-block: calc(var(--size-24) + var(--control-height-lg));
    color: var(--color-text-secondary);
  }

  .toggle::after {
    position: absolute;
    inset: 0;
    content: "";
  }

  .toggle:focus-visible {
    outline: none;
  }

  .toggle:focus-visible::after {
    outline: var(--focus-ring-width) solid var(--color-focus-ring);
    outline-offset: calc(-1 * var(--focus-ring-offset));
    border-radius: var(--radius-xl);
  }

  .chevron {
    display: grid;
    transition: transform var(--motion-state);
  }

  .expanded .chevron {
    transform: rotate(180deg);
  }

  @media (hover: hover) {
    article:has(.toggle:hover) {
      background: var(--color-action-subtle-hover);
    }
    .toggle:hover {
      color: var(--color-text-accent);
    }
  }

  article:has(.toggle:active) {
    background: var(--color-action-subtle-active);
  }

  .expanded {
    background: var(--color-action-neutral-active);
  }

  .expanded .toggle {
    color: var(--color-text-accent);
  }

  .details {
    display: grid;
    grid-area: details;
    gap: var(--space-2);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .details:has(> *) {
    padding-block-start: var(--space-3);
  }

  /* A positioned badge must not intercept the preview button. */
  article:not(.expanded) .details {
    pointer-events: none;
  }

  .expanded .details {
    position: relative;
  }

  p {
    margin: 0;
    max-inline-size: var(--layout-readable-measure-long);
    color: var(--color-text-secondary);
    font: var(--text-body-sm);
    white-space: pre-line;
  }

  article:not(.expanded) p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .labels {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .labels li {
    min-inline-size: 0;
  }

  .compact {
    display: none;
  }

  .facts,
  .more {
    color: var(--color-text-muted);
    font: var(--text-meta);
  }

  .facts {
    display: grid;
    grid-area: facts;
    justify-items: start;
    gap: var(--space-1) var(--space-3);
    padding-block-start: var(--space-1);
    font-variant-numeric: tabular-nums;
  }

  .language,
  .facts time {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  /* Keep the same reading edge for every title, edit time and label. */
  @container projects (width < 44rem) {
    article:not(.expanded) .title {
      display: -webkit-box;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    article:not(.expanded) .details:not(:has(.labels)),
    article:not(.expanded) p,
    article:not(.expanded) .labels li:nth-child(n + 3):not(.compact) {
      display: none;
    }

    .compact {
      display: list-item;
    }

    .details:has(> *) {
      padding-block-start: var(--space-2);
    }

    .facts {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .language {
      grid-row: 1 / 3;
      grid-column: 2;
      align-self: center;
    }
  }

  /* Phone previews end with a single line. Keep both dates near the title above a long expanded premise. */
  @container projects (width < 36rem) {
    article {
      padding-block: var(--space-4);
    }

    article:not(.expanded) {
      grid-template-areas:
        "heading toggle"
        "details details"
        "facts facts";
    }

    article:not(.expanded) .created,
    .language > span {
      display: none;
    }

    .facts {
      padding-block-start: var(--space-2);
    }

    .language {
      grid-row: 1;
    }
  }

  @container projects (min-width: 36rem) {
    .art {
      display: block;
    }
  }

  @container projects (36rem <= width < 44rem) {
    article:has(.art) {
      grid-template-columns: var(--art-width) minmax(0, 1fr) auto;
      grid-template-areas:
        "art heading toggle"
        "art facts facts"
        "art details details";
    }

    .expanded:has(.art) {
      grid-template-areas:
        "art heading toggle"
        "art facts facts"
        "details details details";
    }
  }

  @container projects (min-width: 44rem) {
    article {
      grid-template-rows: auto 1fr;
      grid-template-columns: minmax(0, 1fr) auto auto;
      grid-template-areas:
        "heading facts toggle"
        "details facts toggle";
      column-gap: var(--space-6);
      align-items: start;
    }

    article:has(.art) {
      grid-template-columns: var(--art-width) minmax(0, 1fr) auto auto;
      grid-template-areas:
        "art heading facts toggle"
        "art details facts toggle";
    }

    article:not(:has(.details > *)) .heading {
      grid-row: 1 / -1;
      align-self: center;
    }

    .details:has(> *) {
      padding-block-start: var(--space-1);
    }

    .facts,
    .toggle {
      min-block-size: var(--art-height);
    }

    .facts {
      align-content: center;
      justify-items: end;
      padding-block-start: 0;
    }

    .facts time {
      flex-direction: row-reverse;
    }
  }
</style>
