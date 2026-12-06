<!-- The page of a contract test: the backend's own form, with a control of the plainest kind
     for each of the contract's values, named as the backend names it. -->
<script lang="ts">
  import type { FormBackend, FormValueKind } from "../../backend/types.js";
  import type { ContractValues } from "./world.js";

  interface Page {
    backend: FormBackend<ContractValues, string | undefined>;
    values: ContractValues;
    onsubmit: () => Promise<void>;
  }

  let { backend, values, onsubmit }: Page = $props();

  // svelte-ignore state_referenced_locally
  const attributes = backend.formAttributes({ onsubmit });
  const named = (path: string, kind: FormValueKind): string => backend.fieldName(path, kind);
</script>

<form {...attributes} hidden>
  <input name={named("name", "string")} value={values.name} />
  <input name={named("seats", "number")} value={String(values.seats)} />
  <input type="checkbox" name={named("news", "boolean")} checked={values.news} />
  {#each values.tags as tag, at (at)}
    <input name={named("tags", "string-list")} value={tag} />
  {/each}
  {#each values.ids as id, at (at)}
    <input name={named("ids", "number-list")} value={String(id)} />
  {/each}
  {#each values.lines as line, at (at)}
    <input name={named(`lines.${String(at)}.sku`, "string")} value={line.sku} />
  {/each}
</form>
