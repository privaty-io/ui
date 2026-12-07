<script lang="ts" generics="Row">
  import { announce, getUiConfig, LoadingOverlay, ScrollArea } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { untrack } from "svelte";
  import { tableLabels } from "../config.js";
  import { tableRecipe } from "../theme/recipes.js";
  import type { ColumnEntry } from "../column/entry.js";
  import { attach } from "../controller/link.js";
  import { setColumns } from "./context.js";
  import { watchSizes } from "./measure.js";
  import { keepFocusClear } from "./reveal.js";
  import { isSource, keyed, keyProblems, type KeyProblem } from "./rows.js";
  import { TableOrder } from "./order.svelte.js";
  import { revealColumn, startAt, type Anchor } from "./scroll.js";
  import TableBody from "./table-body.svelte";
  import TableFoot from "./table-foot.svelte";
  import TableHead from "./table-head.svelte";
  import TablePages from "./table-pages.svelte";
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
    controller: controllerProp,
    onsortchange,
    onpagechange,
    onpagesizechange,
    density: densityProp,
    initialColumn,
    children,
    empty,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TableProps<Row> = $props();

  const config = getUiConfig();
  const defaults = useDefaults("Table", ["density"]);
  const recipe = useRecipe(tableRecipe);
  const view = new TableView<Row>();
  setColumns(view.roster);

  let holder = $state<HTMLDivElement | null>(null);
  let scroller = $state<HTMLDivElement | null>(null);
  let table = $state<HTMLTableElement | null>(null);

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
  const order = new TableOrder<Row>({
    rows: () => held,
    loaded: () => !waiting,
    columns: () => view.columns,
    props: () => ({ processing, paginated, total, onsortchange, onpagechange, onpagesizechange }),
    controller: () => (refused ? undefined : controllerProp),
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

  // A table that holds one page of its rows says where they stand among all there are.
  const places = $derived(order.places(view.groups ? 2 : 1, view.summarized ? 1 : 0));

  function sortBy(column: ColumnEntry<Row>): void {
    const direction = order.press(column);
    announce(direction === null ? labels.unsorted : labels.sorted(column.label, direction));
  }
  const named = $derived(rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined);

  // What the scroller is told of the table: how wide the part of it is that is seen, for what
  // spans the table, and how much of each edge its sticky parts cover, so that what takes the
  // focus is scrolled clear of them.
  const scrollStyle = $derived.by((): string | undefined => {
    const { view: seen, head, foot, start, end } = view.sizes;
    if (seen === undefined) return undefined;
    return [
      `--ui-table-view-width: ${String(seen)}px`,
      `scroll-padding-block: ${String(head)}px ${String(foot)}px`,
      `scroll-padding-inline: ${String(start)}px ${String(end)}px`,
    ].join("; ");
  });

  $effect((): (() => void) | undefined => {
    const box = holder;
    if (!box) return undefined;
    const arrange = (): void => {
      const markers = [...box.querySelectorAll<HTMLElement>("[data-table-column]")];
      view.roster.arrange(markers.map((marker) => marker.dataset.tableColumn ?? ""));
    };
    arrange();
    const observer = new MutationObserver(arrange);
    observer.observe(box, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  });

  $effect((): (() => void) | undefined => {
    const area = scroller;
    const grid = table;
    if (!area || !grid) return undefined;
    // The pinned headers are among what is watched: the watch starts over with the columns.
    void view.columns;
    return watchSizes(area, grid, (sizes) => {
      view.measured(sizes);
    });
  });

  $effect((): (() => void) | undefined => {
    const area = scroller;
    const grid = table;
    if (!area || !grid) return undefined;
    return keepFocusClear(area, grid, () => view.sizes);
  });

  let anchor: Anchor | undefined;
  let settled = false;

  $effect((): (() => void) | undefined => {
    const area = scroller;
    const grid = table;
    const field = untrack(() => initialColumn);
    if (!area || !grid || field === undefined) return undefined;
    const hold = startAt(area, grid, field);
    anchor = hold;
    return hold.stop;
  });

  // Rows that come after the table did change how wide its columns are.
  $effect(() => {
    if (loading || settled) return;
    settled = true;
    anchor?.again();
  });

  let loaded = untrack(() => !loading);

  $effect(() => {
    const now = !loading;
    if (now && !loaded) announce(untrack(() => labels.rowCount(order.total ?? shown.length)));
    loaded = now;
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
  });

  $effect((): (() => void) | undefined => {
    const area = scroller;
    const grid = table;
    const given = controllerProp;
    if (!area || !grid || !given) return undefined;
    const attached = given[attach]({
      reveal(field, behavior) {
        // Where the table stands is the caller's from here on.
        anchor?.stop();
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        revealColumn(area, grid, field, still ? "instant" : behavior);
      },
    });
    if (!attached) {
      refused = true;
      warn("controller", "its controller drives another table already. It runs without one.");
      return undefined;
    }
    // Asked for before there was a table: it starts there, as at its `initialColumn`.
    if (attached.wanted !== undefined) {
      anchor?.stop();
      anchor = startAt(area, grid, attached.wanted);
    }
    return () => {
      anchor?.stop();
      attached.release();
    };
  });

  $effect(() => {
    if (!named) warn("name", "it has no name. Give it an aria-label, or aria-labelledby.");
  });

  $effect(() => {
    const fields = view.roster.declared.map((column) => column.field);
    const twice = fields.find((field, index) => fields.indexOf(field) !== index);
    if (twice !== undefined) {
      warn(`field:${twice}`, `two columns have the field "${twice}". The second is left out.`);
    }
  });
</script>

<div
  data-ui="table"
  data-ui-density={density}
  data-loading={loading ? "" : undefined}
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
    <ScrollArea
      orientation="both"
      data-ui="table.scroll"
      aria-label={rest["aria-label"]}
      aria-labelledby={rest["aria-labelledby"]}
      bind:ref={scroller}
      class={recipe.part("scroll", classes?.scroll)}
      style={scrollStyle}
    >
      <table
        data-ui="table.table"
        {...rest}
        bind:this={
          () => table,
          (node) => {
            table = node;
            ref = node;
          }
        }
        aria-rowcount={places?.count}
        class={recipe.part("table", classes?.table)}
        style:--ui-table-pinned-start={view.pinnedStart}
      >
        <TableHead
          {view}
          {classes}
          sort={order.sort}
          onsort={sortBy}
          placed={places !== undefined}
        />
        <TableBody
          {view}
          rows={shown}
          first={places?.first}
          {classes}
          blank={!loading && shown.length === 0}
          {filtered}
          title={filtered ? labels.emptyFiltered : labels.empty}
          size={density === "compact" ? "sm" : "md"}
          {empty}
        />
        <TableFoot {view} rows={order.shown} allRows={order.all} place={places?.count} {classes} />
      </table>
    </ScrollArea>
  </LoadingOverlay>
  {#if order.paged}<TablePages {order} {loading} {pageSizeOptions} {classes} />{/if}
</div>
