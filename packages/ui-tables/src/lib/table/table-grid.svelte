<!-- Internal. What scrolls in a table: the scroller, and in it the table with its head, its
     body and its foot, and what those learn from the page. It is created after the columns
     have said what they are. -->
<script lang="ts" generics="Row">
  import { announce, getUiConfig, ScrollArea } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { untrack, type Snippet } from "svelte";
  import type { HTMLTableAttributes } from "svelte/elements";
  import type { ColumnEntry } from "../column/entry.js";
  import { tableLabels } from "../config.js";
  import type { TableController } from "../controller/controller.svelte.js";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableFocus } from "./focus.svelte.js";
  import { watchSizes } from "./measure.js";
  import type { TableOrder } from "./order.svelte.js";
  import { keepFocusClear } from "./reveal.js";
  import type { KeyedRow } from "./rows.js";
  import { standing } from "./stand.svelte.js";
  import TableBody from "./table-body.svelte";
  import TableFoot from "./table-foot.svelte";
  import TableHead from "./table-head.svelte";
  import type { RowTools } from "./tools.js";
  import type { TableClasses, TableEmptyArgs } from "./types.js";
  import type { TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    order: TableOrder<Row>;
    tools: RowTools<Row>;
    focus: TableFocus;
    /** The rows on screen. */
    rows: readonly KeyedRow<Row>[];
    loading: boolean;
    filtered: boolean;
    /** The size of what an empty table shows. */
    size: "sm" | "md";
    initialColumn: string | undefined;
    controller: TableController | undefined;
    /** The controller drives another table already. */
    refused: () => void;
    /** What the `<table>` is given: every attribute the table's component does not know. */
    attributes: Omit<HTMLTableAttributes, "class" | "children">;
    classes: TableClasses | undefined;
    empty: Snippet<[TableEmptyArgs]> | undefined;
    /** Bindable. The scroller. */
    scroller?: HTMLDivElement | null;
    /** Bindable. The `<table>`. */
    ref?: HTMLTableElement | null;
  }

  let {
    view,
    order,
    tools,
    focus,
    rows,
    loading,
    filtered,
    size,
    initialColumn,
    controller,
    refused,
    attributes,
    classes,
    empty,
    scroller = $bindable(),
    ref = $bindable(),
  }: Props = $props();

  const config = getUiConfig();
  const recipe = useRecipe(tableRecipe);
  const labels = $derived(tableLabels(config));
  let area = $state<HTMLDivElement | null>(null);
  let table = $state<HTMLTableElement | null>(null);

  // The columns are there: what `editing` asks for opens as the table is created, on a server
  // too, and is kept in line with it and with the rows from here on.
  // svelte-ignore state_referenced_locally
  tools.editor.first();
  $effect.pre(() => {
    tools.editor.sync();
  });
  $effect(() => {
    tools.editor.mounted();
  });

  // A table that holds one page of its rows says where they stand among all there are.
  const places = $derived(order.places(view.groups ? 2 : 1, view.summarized ? 1 : 0));

  function sortBy(column: ColumnEntry<Row>): void {
    const direction = order.press(column);
    announce(direction === null ? labels.unsorted : labels.sorted(column.label, direction));
  }

  // What the scroller is told of the table: how wide the part of it is that is seen, for what
  // spans the table, how tall the table is, for what holds that height while rows are replaced,
  // and how much of each edge its sticky parts cover, so that what takes the focus is scrolled
  // clear of them.
  const scrollStyle = $derived.by((): string | undefined => {
    const { view: seen, head, foot, tall, start, end } = view.sizes;
    if (seen === undefined) return undefined;
    return [
      `--ui-table-view-width: ${String(seen)}px`,
      `--ui-table-held-height: ${String(tall)}px`,
      `scroll-padding-block: ${String(head)}px ${String(foot)}px`,
      `scroll-padding-inline: ${String(start)}px ${String(end)}px`,
    ].join("; ");
  });

  $effect((): (() => void) | undefined => {
    const grid = table;
    if (!area || !grid) return undefined;
    // The pinned headers are among what is watched: the watch starts over with the columns,
    // with the two the table adds itself, and with an editor, which releases pins in a narrow
    // container and changes the size of nothing.
    void [view.columns, view.toggles, view.acting, tools.editor.session === null];
    return watchSizes(area, grid, (sizes) => {
      view.measured(sizes);
    });
  });

  $effect(() => (area && table ? keepFocusClear(area, table, () => view.sizes) : undefined));

  standing({
    scroller: () => area,
    table: () => table,
    initialColumn: () => initialColumn,
    loading: () => loading,
    controller: () => controller,
    form: () => tools.editor.session?.form ?? null,
    refused: () => {
      refused();
    },
  });

  let loaded = untrack(() => !loading);

  $effect(() => {
    const now = !loading;
    if (now && !loaded) announce(untrack(() => labels.rowCount(order.total ?? rows.length)));
    loaded = now;
  });
</script>

<ScrollArea
  orientation="both"
  data-ui="table.scroll"
  aria-label={attributes["aria-label"]}
  aria-labelledby={attributes["aria-labelledby"]}
  bind:ref={
    () => area,
    (node) => {
      area = node ?? null;
      scroller = area;
    }
  }
  class={recipe.part("scroll", classes?.scroll)}
  style={scrollStyle}
  {...focus.attributes}
>
  <table
    data-ui="table.table"
    {...attributes}
    bind:this={
      () => table,
      (node) => {
        table = node;
        ref = node;
      }
    }
    aria-rowcount={places?.count}
    data-editing={tools.editor.session ? "" : undefined}
    class={recipe.part("table", classes?.table)}
    style:--ui-table-pinned-start={view.pinnedStart}
  >
    <TableHead
      {view}
      {tools}
      {classes}
      sort={order.sort}
      onsort={sortBy}
      placed={places !== undefined}
    />
    <TableBody
      {view}
      {tools}
      {rows}
      first={places?.first}
      {classes}
      blank={!loading && rows.length === 0}
      {filtered}
      title={filtered ? labels.emptyFiltered : labels.empty}
      {size}
      {empty}
    />
    <TableFoot {view} rows={order.shown} allRows={order.all} place={places?.count} {classes} />
  </table>
</ScrollArea>
