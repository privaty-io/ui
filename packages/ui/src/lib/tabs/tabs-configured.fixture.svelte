<!-- Two Tabs under a config that sets defaults and adds a variant. -->
<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import Tab from "./tab.svelte";
  import Tabs from "./tabs.svelte";
  import type { TabsVariant } from "./types.js";

  setUiConfig({
    defaults: { Tabs: { variant: "pill", orientation: "vertical", size: "sm" } },
    recipes: { tabs: { variants: { boxed: "border-ui" } } },
  });

  // A project names its variant in `TabsVariants`. A test cannot: it would name it for all.
  const boxed = "boxed" as TabsVariant;
</script>

<Tabs aria-label="Defaults">
  <Tab value="a" label="A">A</Tab>
</Tabs>
<Tabs aria-label="Added" variant={boxed}>
  <Tab value="a" label="A">A</Tab>
</Tabs>
