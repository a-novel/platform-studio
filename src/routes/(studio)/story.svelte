<script module lang="ts">
  import type { ShellViewModel } from "./controller.svelte";

  import type { Snippet } from "svelte";

  /** Fixed-state Storybook harness around the pure shell. */
  export interface ShellStoryProps {
    model: ShellViewModel;
    /** Whether the platform collects browser telemetry, which adds the Privacy destination. */
    collectsTelemetry?: boolean;
    /** Whether the server could read where the account platform lives, which its links need. */
    accountLinks?: boolean;
    /** A planned downtime, which the shell announces. */
    downtime?: { start: Date; end: Date };
    /** Whether that downtime has started. */
    started?: boolean;
    /** The complete screen to review with the real navigation and sticky bars. */
    page?: Snippet;
    /** Content after the home page, such as filler to scroll past sticky elements. */
    children?: Snippet;
  }
</script>

<script lang="ts">
  import type { ShellController } from "./controller.svelte";
  import Screen from "./screen.svelte";

  import { getI18nContext } from "@a-novel-kit/nodelib-i18n/svelte";
  import { fixedOpen } from "@a-novel-kit/uikit-storybook";

  let {
    model,
    collectsTelemetry,
    accountLinks = true,
    downtime,
    started = true,
    page,
    children,
  }: ShellStoryProps = $props();
  const { t } = getI18nContext();

  const controller: ShellController = {
    get state() {
      return {
        model,
        homeHref: "#home",
        accountHref: accountLinks ? "#account" : null,
        invitationHref: accountLinks ? "#invitation" : null,
        privacyHref: collectsTelemetry ? "#privacy" : null,
        logoutAction: "#logout",
        platformDowntime: downtime && {
          downtime: { components: ["service-authentication.database"], ...downtime },
          started,
          timeZone: "UTC",
        },
      };
    },
    get navigationDialog() {
      return fixedOpen(model.drawerOpen);
    },
    navigationHref: (open) => (open ? "#navigation" : "#home"),
    signInHref: () => "#sign-in",
    toggleRail: () => {},
  };
</script>

<!-- A fixed scenario: the logout form never leaves the story. -->
<div class="story-frame" onsubmit={(event) => event.preventDefault()}>
  <Screen {controller}>
    {#if page}
      {@render page()}
    {:else}
      <h1 class="page-heading">{t("shell.projects")}</h1>
    {/if}
    {@render children?.()}
  </Screen>
</div>

<style>
  .page-heading {
    position: absolute;
    clip-path: inset(50%);
    margin: 0;
    inline-size: var(--border-width-thin);
    block-size: var(--border-width-thin);
    overflow: hidden;
    white-space: nowrap;
  }

  .story-frame {
    inline-size: 100%;
    min-block-size: 100dvb;
  }
</style>
