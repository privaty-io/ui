<script lang="ts" generics="Row">
  import { useDefaults } from "@privaty/ui/recipes";
  import { DEV } from "esm-env";
  import { onDestroy } from "svelte";
  import { getColumns } from "../table/context.js";
  import { propertyOf, textOf } from "../table/rows.js";
  import type { ColumnEntry } from "./entry.js";
  import type { ColumnProps } from "./types.js";

  const {
    field,
    label,
    accessor,
    format,
    align,
    width,
    pin,
    group,
    rowHeader,
    clippedFocusable,
    sortable,
    sortField,
    compare,
    required,
    createValue,
    editValue,
    editField,
    editEndField,
    editorGroup,
    classes,
    editor,
    cell,
    summary,
  }: ColumnProps<Row> = $props();

  const marker = $props.id();
  const defaults = useDefaults("Column", ["align", "sortable"]);
  const columns = getColumns<Row>();

  // Every member is read where the table asks for it, so a prop that changes changes the table.
  const entry: ColumnEntry<Row> = {
    marker,
    get field() {
      return field;
    },
    get label() {
      return label;
    },
    get align() {
      return align ?? defaults()?.align ?? "start";
    },
    get width() {
      return width;
    },
    get pin() {
      return pin;
    },
    get group() {
      return group;
    },
    get rowHeader() {
      return rowHeader ?? false;
    },
    get clippedFocusable() {
      return clippedFocusable ?? true;
    },
    get sortable() {
      return sortable ?? defaults()?.sortable ?? false;
    },
    get sortField() {
      return sortField;
    },
    get compare() {
      return compare;
    },
    get required() {
      return required ?? false;
    },
    get createValue() {
      return createValue;
    },
    get editField() {
      return editField;
    },
    get editEndField() {
      // A grouped column is one entry of a list, and has no second path.
      return editorGroup === undefined ? editEndField : undefined;
    },
    get editorGroup() {
      return editorGroup;
    },
    get editor() {
      return editor;
    },
    get classes() {
      return classes;
    },
    get cell() {
      return cell;
    },
    get summary() {
      return summary;
    },
    value: (row) => (accessor ? accessor(row) : propertyOf(row, field)),
    editValue: (row) => (editValue ? editValue(row) : entry.value(row)),
    text: (value, row) => (format ? format(value, row) : textOf(value)),
  };

  // While the column is created, not after it has mounted: a server renders the table with it.
  if (columns) onDestroy(columns.add(entry));

  $effect(() => {
    if (DEV && !columns) {
      console.warn(
        `[@privaty/ui-tables] Column "${field}": no table. A Column renders nothing outside a Table.`,
      );
    }
  });

  $effect(() => {
    if (DEV && pin !== undefined && width === undefined) {
      console.warn(
        `[@privaty/ui-tables] Column "${field}": a pinned column needs a width. Until its real ` +
          "width is measured, the columns pinned beside it stand in the wrong place.",
      );
    }
  });
</script>

<!-- Where the column is written among its table's children, which nothing else can say of a
     column that came later. -->
{#if columns}<span hidden data-table-column={marker}></span>{/if}
