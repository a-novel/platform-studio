<!--
@component
A project preview. Expanding it reveals the full premise, every label and both dates.
-->
<script lang="ts">
  import { localeNames } from "#lib/i18n/config.js";

  import type { ProjectRow } from "./controller.svelte";
  import { timeAgo } from "./dates";

  import { getI18nContext } from "@a-novel-kit/nodelib-i18n/svelte";
  import { Badge, LanguageName, PanelHeader } from "@a-novel-kit/uikit";

  import { BookOpen, Bookmark, ChevronDown } from "@lucide/svelte";

  let {
    project,
    now,
    genres,
    latest,
    expanded,
    ontoggle,
  }: {
    project: ProjectRow;
    now: Date;
    genres: Record<string, string>;
    latest: boolean;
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
  const latestLabel = $derived(latest ? t("projects.row.latest") : undefined);
</script>

<article class={{ expanded }} aria-labelledby="{id}-title">
  <div class="art" aria-hidden="true">
    {#if logo}
      <img src={logo} alt="" loading="lazy" decoding="async" onerror={() => (failedLogo = logo)} />
    {:else}
      <span class="placeholder"><BookOpen size="var(--size-8)" /></span>
    {/if}
  </div>

  <div class="heading">
    <PanelHeader titleId="{id}-title">
      {#snippet title()}<span class="title" lang={project.language} dir="auto">{project.title}</span>{/snippet}
    </PanelHeader>
  </div>

  <button
    type="button"
    class="toggle"
    aria-label={t("projects.row.details", { title: project.title })}
    title={latestLabel}
    aria-expanded={expanded}
    aria-controls="{id}-details"
    onclick={ontoggle}
  >
    <span class="chevron"><ChevronDown size="var(--icon-size-md)" aria-hidden="true" /></span>
  </button>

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
    {#if expanded}
      <time datetime={project.createdAt.toISOString()}>
        {t("projects.row.created", {
          when: project.createdAt.toLocaleDateString(i18n.language, { dateStyle: "long" }),
        })}
      </time>
    {/if}
  </div>

  <div class="facts">
    <time class={{ latest }} datetime={project.editedAt.toISOString()}>
      {t("projects.row.edited", { when: timeAgo(project.editedAt, now, i18n.language) })}
      {#if latest}
        <Bookmark size="var(--icon-size-md)" fill="currentColor" aria-label={latestLabel} role="img" />
      {/if}
    </time>
    <span class="language">
      <LanguageName
        locale={project.language}
        name={localeNames[project.language]}
        style="flex-direction: row-reverse"
      />
    </span>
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
      "facts toggle"
      "details details";
    column-gap: var(--space-4);
    align-items: center;
    transition: background-color var(--motion-state);
    padding: var(--space-6);
  }

  .art {
    display: none;
    grid-area: art;
    justify-content: center;
    align-items: center;
    block-size: var(--art-height);
  }

  /* Keep the image, including transparent edges, clear of the fallback's tile. */
  .art img {
    inline-size: 100%;
    block-size: 100%;
    object-fit: contain;
  }

  .placeholder {
    display: grid;
    place-items: center;
    border-radius: var(--radius-lg);
    background: var(--color-surface-selected);
    inline-size: var(--art-height);
    block-size: var(--art-height);
    color: var(--color-text-accent);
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

  .facts,
  .labels {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }

  .labels {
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
  .more,
  time {
    color: var(--color-text-muted);
    font: var(--text-meta);
  }

  .facts {
    grid-area: facts;
    padding-block-start: var(--space-1);
  }

  .facts time {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .facts .latest {
    color: var(--color-feedback-highlight-text);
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

    article:not(.expanded) p,
    article:not(.expanded) .language,
    article:not(.expanded) .labels li:nth-child(n + 3):not(.compact) {
      display: none;
    }

    .compact {
      display: list-item;
    }

    .details:has(> *) {
      padding-block-start: var(--space-2);
    }
  }

  @container projects (min-width: 36rem) {
    .art {
      display: flex;
    }
  }

  @container projects (36rem <= width < 44rem) {
    article {
      grid-template-columns: var(--art-width) minmax(0, 1fr) auto;
      grid-template-areas:
        "art heading toggle"
        "art facts toggle"
        "art details details";
    }

    .expanded {
      grid-template-areas:
        "art heading toggle"
        "art facts toggle"
        "details details details";
    }
  }

  @container projects (min-width: 44rem) {
    article {
      grid-template-rows: auto 1fr;
      grid-template-columns: var(--art-width) minmax(0, 1fr) auto auto;
      grid-template-areas:
        "art heading facts toggle"
        "art details facts toggle";
      column-gap: var(--space-6);
      align-items: start;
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
      flex-direction: column;
      justify-content: center;
      align-items: flex-end;
      padding-block-start: 0;
    }

    .facts time {
      display: grid;
      grid-template-columns: auto var(--icon-size-md);
    }
  }
</style>
