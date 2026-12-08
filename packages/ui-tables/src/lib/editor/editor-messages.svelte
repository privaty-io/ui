<!-- Internal. The row under an editor that says what belongs to no field, while there is
     something to say. -->
<script lang="ts" generics="Row">
  import { FormError } from "@privaty/ui-forms";
  import { useRecipe } from "@privaty/ui/recipes";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableClasses } from "../table/types.js";
  import type { EditorSession } from "./editor.svelte.js";

  interface Props {
    session: EditorSession<Row>;
    /** How many columns the row spans. */
    span: number;
    /** The place of the editor's row, where the table says such places. */
    place: number | undefined;
    classes: TableClasses | undefined;
  }

  const { session, span, place, classes }: Props = $props();

  const recipe = useRecipe(tableRecipe);
  // svelte-ignore state_referenced_locally
  const { form } = session;
</script>

{#if form.formErrors.length > 0 || form.submitError !== undefined}
  <tr
    data-ui="table.message-row"
    aria-rowindex={place}
    class={recipe.part("messageRow", classes?.messageRow)}
  >
    <td colspan={span}>
      <!-- As wide as what is seen of the table, and it stays there. -->
      <div class="sticky start-0 w-(--ui-table-view-width,100cqw)">
        <FormError {form} />
      </div>
    </td>
  </tr>
{/if}
