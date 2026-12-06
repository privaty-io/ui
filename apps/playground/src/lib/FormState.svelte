<!-- What a controller says of its form, for the eye and for the checks. -->
<script lang="ts">
  import { Badge } from "@privaty/ui";
  import type { FormController } from "@privaty/ui-forms";

  const { form, name, said }: { form: FormController; name: string; said: string } = $props();

  const flags = $derived([
    ["ready", form.ready],
    ["dirty", form.dirty],
    ["valid", form.valid],
    ["submitting", form.submitting],
    ["attempted", form.submitAttempted],
  ] as const);

  // For a check: the page's script has run.
  let live = $state(false);
  $effect(() => {
    live = true;
  });
</script>

<div
  class="mt-4 flex flex-wrap items-center gap-2 text-ui-sm text-ui-muted"
  data-test="{name}-state"
  data-live={live ? "" : undefined}
>
  {#each flags as [flag, on] (flag)}
    <Badge tone={on ? "positive" : "neutral"} data-flag={flag} data-on={on ? "" : undefined}>
      {flag}
    </Badge>
  {/each}
  <span data-test="{name}-said">{said}</span>
</div>
