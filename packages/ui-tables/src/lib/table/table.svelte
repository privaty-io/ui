<script lang="ts" generics="Row">
  import { getUiConfig, LoadingOverlay } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { untrack } from "svelte";
  import { tableLabels } from "../config.js";
  import { TableEditor } from "../editor/editor.svelte.js";
  import { editorProblems } from "../editor/problems.js";
  import { tableRecipe } from "../theme/recipes.js";
  import { setColumns } from "./context.js";
  import { TableExpansion } from "./expansion.svelte.js";
  import { TableFocus } from "./focus.svelte.js";
  import { TableOrder } from "./order.svelte.js";
  import { TableRemoval } from "./removal.svelte.js";
  import { isSource, keyed, keyProblems, type KeyProblem } from "./rows.js";
  import TableDelete from "./table-delete.svelte";
  import TableGrid from "./table-grid.svelte";
  import TablePages from "./table-pages.svelte";
  import type { RowTools } from "./tools.js";
  import type { TableProps } from "./types.js";
  import { TableView } from "./view.svelte.js";
  import { warnOnce } from "./warn.js";

  let {
    rows,
    rowKey,
    loading: loadingProp,
    filtered: filteredProp,
    processing,
    sort: sortProp = $bindable(),
    paginated,
    page: pageProp = $bindable(),
    pageSize: pageSizeProp = $bindable(),
    pageSizeOptions,
    total,
    expanded: expandedProp = $bindable(),
    editing: editingProp = $bindable(),
    editorSchema,
    editorForm,
    creatable,
    editable,
    editorLabelPlacement,
    saveEnabledWhen,
    controller: controllerProp,
    onsortchange,
    onpagechange,
    onpagesizechange,
    onexpandedchange,
    ondelete,
    confirmDelete,
    oncreate,
    onupdate,
    oneditingchange,
    density: densityProp,
    initialColumn,
    actionsWidth,
    children,
    detail,
    actions,
    formContent,
    empty,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TableProps<Row> = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Table", ["density"]);
  const recipe = useRecipe(tableRecipe);
  const view: TableView<Row> = new TableView<Row>({
    toggles: () => detail !== undefined,
    acting: () =>
      ondelete !== undefined || actions !== undefined || editor.creatable || editor.editable,
    actionsWidth: () => actionsWidth,
  });
  setColumns(view.roster);

  let holder = $state<HTMLDivElement | null>(null);
  let scroller = $state<HTMLDivElement | null>(null);
  const focus = new TableFocus(() => scroller);

  const warn = warnOnce("Table");
  const complain = (problem: KeyProblem): void => {
    warn(problem, keyProblems[problem]);
  };

  const labels = $derived(tableLabels(config));
  const density = $derived(densityProp ?? defaults()?.density);
  const filtered = $derived(filteredProp ?? false);
  const held = $derived(isSource(rows) ? (rows.current ?? []) : rows);
  // A source that has yet to load has no rows, which is not the same as having none.
  const waiting = $derived(isSource(rows) && (rows.current === null || rows.current === undefined));
  const loading = $derived((loadingProp ?? false) || (isSource(rows) && rows.loading) || waiting);
  // A second table with a controller that has one runs without it.
  let refused = $state(false);
  const controller = $derived(refused ? undefined : controllerProp);
  const order = new TableOrder<Row>({
    rows: () => held,
    loaded: () => !waiting,
    columns: () => view.columns,
    props: () => ({ processing, paginated, total, onsortchange, onpagechange, onpagesizechange }),
    controller: () => controller,
    locale: () => config.locale,
    sort: { get: () => sortProp, set: (value) => (sortProp = value) },
    page: { get: () => pageProp, set: (value) => (pageProp = value) },
    pageSize: { get: () => pageSizeProp, set: (value) => (pageSizeProp = value) },
    unknown(field) {
      warn(
        `sort:${field}`,
        `no column is sorted by "${field}". That part of \`sort\` is left out.`,
      );
    },
  });
  const shown = $derived(keyed(order.shown, rowKey, complain));
  const editor: TableEditor<Row> = new TableEditor<Row>({
    id: uid,
    editing: { get: () => editingProp, set: (value) => (editingProp = value) },
    controller: () => controller,
    rows: () => shown,
    columns: () => view.columns,
    loading: () => loading,
    props: () => ({
      editorSchema,
      editorForm,
      creatable,
      editable,
      oncreate,
      onupdate,
      oneditingchange,
    }),
    closing(opener) {
      focus.after(opener);
    },
  });
  const tools: RowTools<Row> = {
    id: uid,
    expansion: new TableExpansion({
      expanded: { get: () => expandedProp, set: (value) => (expandedProp = value) },
      controller: () => controller,
      changed: () => onexpandedchange,
    }),
    removal: new TableRemoval<Row>({
      props: () => ({ ondelete, confirmDelete }),
      labels: () => labels,
    }),
    get detail() {
      return detail;
    },
    get actions() {
      return actions;
    },
    get deletable() {
      return ondelete !== undefined;
    },
    editor,
    get formContent() {
      return formContent;
    },
    get labelPlacement() {
      return editorLabelPlacement ?? "floating";
    },
    get saveEnabledWhen() {
      return saveEnabledWhen;
    },
    warn,
  };
  const named = $derived(rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined);

  $effect(() => (holder ? view.roster.watch(holder) : undefined));

  // A row that leaves with the focus in it hands the focus to the scroller. What decides the
  // rows on screen is read, and not the rows: this runs before the columns are there to sort by.
  $effect.pre(() => {
    void [held, order.sort, order.page, order.pageSize];
    untrack(() => {
      focus.follow();
    });
  });

  // A page that is gone under the user: the one write of the table that no press caused.
  $effect(() => {
    order.correct();
  });

  $effect(() => {
    if (paginated === true && processing === "external" && total === undefined) {
      warn(
        "total",
        "`paginated` under external processing needs a `total`. No pagination is shown.",
      );
    }
    if (!named) warn("name", "it has no name. Give it an aria-label, or aria-labelledby.");
    const fields = view.roster.declared.map((column) => column.field);
    const twice = fields.find((field, index) => fields.indexOf(field) !== index);
    if (twice !== undefined) {
      warn(`field:${twice}`, `two columns have the field "${twice}". The second is left out.`);
    }
    const editing = { creatable, editable, oncreate, onupdate, editorForm, editorSchema };
    for (const [about, message] of editorProblems(editing)) warn(about, message);
  });
</script>

<div
  data-ui="table"
  data-ui-density={density}
  data-loading={loading ? "" : undefined}
  data-editing={editor.open ? "" : undefined}
  class={recipe.root(undefined, className)}
>
  <!-- The columns say what they are before anything of them is drawn, on a server too. -->
  <div hidden bind:this={holder}>{@render children()}</div>
  <!-- The overlay has the table's name while it loads, when focus may wait on it. At other times
       it would only be a third thing that says the name, around the scroller and the table. -->
  <LoadingOverlay
    {loading}
    label={labels.loading}
    aria-label={loading ? rest["aria-label"] : undefined}
    aria-labelledby={loading ? rest["aria-labelledby"] : undefined}
    class="flex min-h-0 flex-1 flex-col"
    classes={{ content: "flex min-h-0 flex-1 flex-col" }}
  >
    <TableGrid
      {view}
      {order}
      {tools}
      {focus}
      rows={shown}
      {loading}
      {filtered}
      size={density === "compact" ? "sm" : "md"}
      {initialColumn}
      controller={controllerProp}
      refused={() => {
        refused = true;
        warn("controller", "its controller drives another table already. It runs without one.");
      }}
      attributes={rest}
      {classes}
      {empty}
      bind:scroller
      bind:ref
    />
  </LoadingOverlay>
  {#if order.paged}<TablePages {order} {loading} {pageSizeOptions} {classes} />{/if}
  {#if ondelete}
    <TableDelete
      removal={tools.removal}
      onclose={() => {
        focus.back(tools.removal.opener);
      }}
    />
  {/if}
</div>
