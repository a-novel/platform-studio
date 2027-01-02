<!--
@component
Creates a project: its title, language, premise, genres and tags, and its logo.
-->
<script lang="ts">
  import { localeNames } from "#lib/i18n/config.js";

  import type { LogoRefusal, ProjectEditor, ProjectsController, SaveFeedback } from "./controller.svelte";
  import { type GenreFamily, genreChoices } from "./genres";
  import LogoField from "./logo-field.svelte";

  import { getI18nContext } from "@a-novel-kit/nodelib-i18n/svelte";
  import {
    Button,
    ChipGroup,
    Dialog,
    ErrorSummary,
    Field,
    Input,
    LanguageName,
    Select,
    type SelectOption,
    Stack,
    TagInput,
    Textarea,
  } from "@a-novel-kit/uikit";
  import { Language } from "@a-novel/service-narrative-engine-rest";

  let {
    controller,
    editor,
    families,
  }: {
    controller: ProjectsController;
    editor: ProjectEditor;
    /** The genres to offer, by family. */
    families: readonly GenreFamily[];
  } = $props();
  const i18n = getI18nContext();
  const { t } = i18n;
  const formId = $props.id();

  const busy = $derived(editor.saving || editor.readingLogo);
  const genres = $derived(genreChoices(families, i18n.language));
  const issues = $derived(editor.failure?.status === "invalid" ? editor.failure.issues : []);
  const failure = $derived(editor.failure);
  const blocked = $derived(
    failure?.status === "failed" && (failure.feedback === "projectsFull" || failure.feedback === "notFound")
  );
  const fields = $derived({
    title: issue("title"),
    language: issue("language"),
    premise: issue("premise"),
    genres: issue("genres"),
    tags: issue("tags"),
    logo: refusalMessage(editor.logoRefusal),
  });
  const errors = $derived(
    Object.entries(fields).flatMap(([id, message]) => (message ? [{ id, message, href: `#${formId}-${id}` }] : []))
  );

  const languages: SelectOption<Language>[] = [
    { value: Language.En, label: localeNames.en, lang: Language.En },
    { value: Language.Fr, label: localeNames.fr, lang: Language.Fr },
  ];

  function issue(field: "title" | "premise" | "language" | "genres" | "tags") {
    const found = issues.find((candidate) => candidate.field === field);
    if (!found) return undefined;
    if (field === "title")
      return found.code === "required" ? t("projects.dialog.titleRequired") : t("projects.dialog.titleTooLong");
    if (field === "premise") return t("projects.dialog.premiseTooLong");
    if (field === "genres") return t("projects.dialog.genresTooMany");
    if (field === "tags")
      return found.code === "tooMany" ? t("projects.dialog.tagsTooMany") : t("projects.dialog.tagsTooLong");
    return t("projects.dialog.languageRequired");
  }

  function failureTitle(value: SaveFeedback) {
    return value === "serviceUnavailable" ? t("projects.dialog.unconfirmed") : t("projects.dialog.saveFailed");
  }

  function feedbackMessage(value: SaveFeedback) {
    switch (value) {
      case "projectsFull":
        return t("projects.dialog.feedback.projectsFull");
      case "notFound":
        return t("projects.dialog.feedback.notFound");
      case "tooManyAttempts":
        return t("projects.dialog.feedback.tooManyAttempts");
      case "serviceUnavailable":
        return editor.savedID
          ? t("projects.dialog.feedback.serviceUnavailable")
          : t("projects.dialog.feedback.checkProjects");
    }
  }

  function refusalMessage(refusal: LogoRefusal | null) {
    switch (refusal) {
      case null:
        return undefined;
      case "unreadable":
        return t("projects.dialog.refusals.unreadable");
      case "dimensions":
        return t("projects.dialog.refusals.dimensions");
      case "format":
        return t("projects.dialog.refusals.format");
      case "tooLarge":
        return t("projects.dialog.refusals.tooLarge");
    }
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (!blocked) void controller.save(new FormData(event.currentTarget));
  }
</script>

<!-- Each language reads in its own words, as in the account's preferences. -->
{#snippet languageOption(option: SelectOption<Language>)}
  <LanguageName locale={option.value} name={option.label} />
{/snippet}

<Dialog
  controller={controller.editorDialog}
  title={editor.savedID ? t("projects.dialog.updateTitle") : t("projects.dialog.createTitle")}
>
  <form
    id="{formId}-form"
    class="project-form"
    method="POST"
    action="?/save"
    enctype="multipart/form-data"
    novalidate
    onsubmit={submit}
  >
    {#if failure?.status === "failed"}
      <ErrorSummary
        headingLevel={3}
        title={failure.project ? t("projects.dialog.logoPending") : failureTitle(failure.feedback)}
        description={feedbackMessage(failure.feedback)}
        errors={[]}
        focusOnMount
      />
    {:else if failure}
      <ErrorSummary
        headingLevel={3}
        title={failure.status === "logo-refused" ? t("projects.dialog.logoPending") : t("projects.dialog.checkFields")}
        {errors}
        focusOnMount
      />
    {/if}

    <Stack>
      <Field label={t("projects.dialog.title")} controlId="{formId}-title" error={fields.title} required>
        {#snippet children(control)}
          <Input {...control} name="title" maxlength={80} autocomplete="off" />
        {/snippet}
      </Field>

      <Field
        label={t("projects.dialog.language")}
        hint={t("projects.dialog.languageHint")}
        controlId="{formId}-language"
        error={fields.language}
      >
        {#snippet children(control)}
          <Select
            {...control}
            name="language"
            options={languages}
            controller={controller.languageSelect}
            renderOption={languageOption}
          />
        {/snippet}
      </Field>
    </Stack>

    <Field
      label={t("projects.dialog.premise")}
      hint={t("projects.dialog.premiseHint")}
      controlId="{formId}-premise"
      error={fields.premise}
    >
      {#snippet children(control)}
        <Textarea {...control} name="premise" rows={4} autoSize />
      {/snippet}
    </Field>

    <Stack>
      <ChipGroup
        legend={t("projects.dialog.genres")}
        hint={t("projects.dialog.genresHint")}
        id="{formId}-genres"
        tabindex={-1}
        error={fields.genres}
        name="genres"
        searchLabel={t("projects.dialog.genresSearch")}
        tone="accent"
        options={genres}
        controller={controller.genreChips}
      />

      <Field
        label={t("projects.dialog.tags")}
        hint={t("projects.dialog.tagsHint")}
        controlId="{formId}-tags"
        error={fields.tags}
      >
        {#snippet children(control)}
          <TagInput {...control} name="tags" controller={controller.tagInput} />
        {/snippet}
      </Field>
    </Stack>

    <LogoField
      controlId="{formId}-logo"
      error={fields.logo}
      draft={editor.logo}
      disabled={busy}
      onchoose={controller.chooseLogo}
      onremove={controller.removeLogo}
    />
  </form>

  {#snippet actions()}
    <Button variant="text" tone="neutral" disabled={busy} onclick={controller.editorDialog.close}>
      {editor.savedID || blocked ? t("projects.dialog.close") : t("projects.dialog.cancel")}
    </Button>
    {#if !blocked}
      <Button type="submit" form="{formId}-form" disabled={busy}>
        {editor.saving
          ? t("projects.dialog.saving")
          : editor.savedID
            ? t("projects.dialog.update")
            : t("projects.dialog.create")}
      </Button>
    {/if}
  {/snippet}
</Dialog>

<style>
  .project-form {
    display: grid;
    gap: var(--space-8);
  }
</style>
