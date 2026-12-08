<!-- Internal. The control of one column in an editor: the column's `editor` snippet, wired to
     the session's form. One is created for a session, and reads it once. -->
<script lang="ts" generics="Row">
  import { setFieldContext } from "@privaty/ui";
  import type { ColumnEntry } from "../column/entry.js";
  import type { RowTools } from "../table/tools.js";
  import type { EditorSession } from "./editor.svelte.js";
  import type { EditorField } from "./plan.js";
  import { wiringOf } from "./wiring.js";

  interface Props {
    tools: RowTools<Row>;
    session: EditorSession<Row>;
    column: ColumnEntry<Row>;
    field: EditorField;
    /** The row that is edited, as it is now. */
    row: Row | undefined;
  }

  const { tools, session, column, field, row }: Props = $props();

  // The form's own context does not reach a control in another cell: how its label shows is
  // said here, to everything the snippet renders.
  setFieldContext(() => ({ labelPlacement: tools.labelPlacement }));

  // svelte-ignore state_referenced_locally
  const { form, mode } = session;
  // svelte-ignore state_referenced_locally
  const wire = wiringOf({
    form,
    field,
    column,
    hidden: () => tools.labelPlacement === "hidden",
    misused(method) {
      tools.warn(
        `wire:${column.field}`,
        method === "range"
          ? `column "${column.field}" has no \`editEndField\`, and \`wire.range()\` needs one.`
          : `column "${column.field}" is a range column. Wire its control with \`wire.range()\`.`,
      );
    },
  });
</script>

{@render column.editor?.({ wire, form, name: field.name, row, mode })}
