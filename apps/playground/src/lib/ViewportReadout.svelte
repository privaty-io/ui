<!-- What the browser says about its viewports, for a check on a phone: no test browser has an
     on-screen keyboard, so the numbers are read off a screenshot. -->
<script lang="ts">
  let lines = $state<string[]>([]);
  let shown = $state<HTMLElement | null>(null);

  const round = (value: number): string => String(Math.round(value * 10) / 10);

  // What `position: fixed` is laid out against, and the safe areas, from an element that is.
  // `dvh` beside it: a dialog's room is counted in that unit.
  function fixedBox(): { height: number; dvh: number; top: string; bottom: string } {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;inset:0;visibility:hidden;pointer-events:none;" +
      "padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)";
    const unit = document.createElement("div");
    unit.style.cssText = "position:absolute;top:0;height:100dvh";
    probe.append(unit);
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const box = {
      height: probe.offsetHeight,
      dvh: unit.offsetHeight,
      top: style.paddingTop,
      bottom: style.paddingBottom,
    };
    probe.remove();
    return box;
  }

  // Where the modal this is shown in stands, as the page sees it. A screenshot that shows it
  // elsewhere was not painted again.
  function surfaceLine(): string[] {
    const surface = shown?.closest('[role="dialog"]');
    if (!surface) return [];
    const { top, bottom } = surface.getBoundingClientRect();
    const veil = surface.parentElement;
    const scrolled = veil?.matches('[data-ui$=".backdrop"]') === true ? veil.scrollTop : 0;
    return [`surface   ${round(top)} to ${round(bottom)}, scrolled ${round(scrolled)}`];
  }

  function read(): void {
    const view = window.visualViewport;
    const root = document.documentElement;
    const fixed = fixedBox();
    const published = ["height", "top"]
      .map((name) => root.style.getPropertyValue(`--ui-visual-viewport-${name}`) || "none")
      .join(" at ");
    lines = [
      view
        ? `visual    ${round(view.height)} tall at ${round(view.offsetTop)}, scale ${round(view.scale)}`
        : "visual    not supported",
      `layout    fixed ${String(fixed.height)}, dvh ${String(fixed.dvh)}, inner ${String(window.innerHeight)}, html ${String(root.clientHeight)}`,
      `published ${published}`,
      `safe area top ${fixed.top}, bottom ${fixed.bottom}`,
      `scrolled  ${round(window.scrollY)}, page top ${round(view?.pageTop ?? 0)}`,
      ...surfaceLine(),
      `ios ${String(CSS.supports("-webkit-touch-callout", "none"))}, focus on ${document.activeElement?.tagName.toLowerCase() ?? "nothing"}`,
    ];
  }

  $effect(() => {
    read();
    const controller = new AbortController();
    const { signal } = controller;
    window.visualViewport?.addEventListener("resize", read, { signal });
    window.visualViewport?.addEventListener("scroll", read, { signal });
    window.addEventListener("resize", read, { signal });
    document.addEventListener("focusin", read, { signal });
    document.addEventListener("focusout", read, { signal });
    // Some of it changes with no event at all.
    const timer = setInterval(read, 500);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  });
</script>

<pre
  bind:this={shown}
  data-test="readout"
  class="overflow-x-auto rounded-ui-control border-ui border-ui-line bg-ui-sunken p-2 font-ui-mono text-ui-xs text-ui-muted">{lines.join(
    "\n",
  )}</pre>
