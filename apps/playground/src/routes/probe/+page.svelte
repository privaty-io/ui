<script lang="ts">
  // A try for the screen reader checks, and no page of the playground: a few ways to write the
  // same thing, to hear which of them a reader gets wrong.
  import { tick } from "svelte";

  // A combobox that is no button, with what the selects put inside one. The markup is a
  // string so that the white space in it is exactly what is written.
  const combo = (probe: string, inside: string): string =>
    `<p><div tabindex="0" data-probe="${probe}" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-label="Fruit ${probe}">${inside}</div></p>`;
  const clip = "display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  const hidden =
    "display:block;position:absolute;overflow:hidden;clip-path:inset(50%);width:1px;height:1px";
  const combos = [
    combo("k1", "Banana"),
    combo("k2", ` <span style="display:flex"><span style="${clip}">Banana</span> </span> `),
    combo("k3", ` <span style="${hidden}">Banana</span> `),
  ].join("");

  // A modal that closes, and where the focus goes then. `same`: the page takes input again
  // and the trigger has the focus in one go, as the library does it. `later`: the trigger has
  // the focus a frame after the page takes input again. `apart`: as `same`, with the dialog
  // written at the end of the page and not beside its trigger. `plain`: the page is never
  // inert.
  const ways = ["same", "later", "apart", "plain"] as const;
  type Way = (typeof ways)[number];
  let open = $state<Way | null>(null);

  // Everything beside the path from the dialog up to the body, as the layers engine does it.
  function isolate(dialog: HTMLElement, on: boolean): void {
    for (let node: HTMLElement | null = dialog; node && node !== document.body;) {
      const parent: HTMLElement | null = node.parentElement;
      for (const beside of parent?.children ?? []) {
        if (beside !== node && beside instanceof HTMLElement) beside.inert = on;
      }
      node = parent;
    }
  }

  const dialogOf = (way: Way): HTMLElement | null =>
    document.querySelector(`[data-probe-dialog="${way}"]`);
  const triggerOf = (way: Way): HTMLElement | null =>
    document.querySelector(`[data-probe="d-${way}"]`);

  async function show(way: Way): Promise<void> {
    open = way;
    await tick();
    const dialog = dialogOf(way);
    if (!dialog) return;
    if (way !== "plain") isolate(dialog, true);
    dialog.querySelector("button")?.focus();
  }

  function close(way: Way): void {
    const dialog = dialogOf(way);
    if (!dialog) return;
    if (way !== "plain") isolate(dialog, false);
    if (way === "later") {
      requestAnimationFrame(() => {
        triggerOf(way)?.focus();
        open = null;
      });
      return;
    }
    triggerOf(way)?.focus();
    open = null;
  }
</script>

{#snippet dialog(way: Way)}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Probe {way}"
    tabindex="-1"
    data-probe-dialog={way}
    onkeydown={(event) => {
      if (event.key === "Escape") close(way);
    }}
  >
    <button type="button">Inside {way}</button>
  </div>
{/snippet}

<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html combos}

{#each ways as way (way)}
  <p>
    <button
      type="button"
      data-probe="d-{way}"
      aria-haspopup="dialog"
      onclick={() => {
        void show(way);
      }}>Open {way}</button
    >
    {#if open === way && way !== "apart"}{@render dialog(way)}{/if}
  </p>
{/each}
<p>Something between the triggers and the end of the page.</p>
<div>
  {#if open === "apart"}{@render dialog("apart")}{/if}
</div>
