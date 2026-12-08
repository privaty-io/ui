<!-- Internal. The editor of a new row, above the first row whatever the order and the page.
     One is created for a session. -->
<script lang="ts" generics="Row">
  import { useRecipe } from "@privaty/ui/recipes";
  import type { RowTools } from "../table/tools.js";
  import type { TableClasses } from "../table/types.js";
  import type { TableView } from "../table/view.svelte.js";
  import { tableRecipe } from "../theme/recipes.js";
  import EditorActions from "./editor-actions.svelte";
  import EditorControl from "./editor-control.svelte";
  import EditorMessages from "./editor-messages.svelte";
  import type { EditorSession } from "./editor.svelte.js";

  interface Props {
    view: TableView<Row>;
    tools: RowTools<Row>;
    session: EditorSession<Row>;
    classes: TableClasses | undefined;
  }

  const { view, tools, session, classes }: Props = $props();

  const recipe = useRecipe(tableRecipe);
</script>

<tr data-ui="table.row" data-editing="" class={recipe.part("row", classes?.row)}>
  {#if view.toggles}
    <td
      data-ui="table.toggle-cell"
      {...view.side("toggle")}
      class={recipe.part("toggleCell", classes?.toggleCell)}
    ></td>
  {/if}
  {#each view.columns as column (column.field)}
    {@const field = session.plan.fields.get(column.field)}
    <td
      data-ui="table.cell"
      {...view.place(column)}
      data-editor={field ? "" : undefined}
      data-flush={field && tools.labelPlacement === "hidden" ? "" : undefined}
      class={recipe.part("cell", [classes?.cell, column.classes?.cell])}
    >
      {#if field}<EditorControl {tools} {session} {column} {field} row={undefined} />{/if}
    </td>
  {/each}
  <td
    data-ui="table.actions"
    {...view.side("actions")}
    class={recipe.part("actions", classes?.actions)}
  >
    <EditorActions {tools} {session} row={undefined} />
  </td>
</tr>
<EditorMessages {session} span={view.span} place={undefined} {classes} />
