<script lang="ts">
  import { Link } from "@privaty/ui";
  import { Footer, Frame, Header } from "@privaty/ui-layouts";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";

  const { children }: { children: Snippet } = $props();

  // A stand-in until the navigation of the layouts is built: plain links in the header.
  const routes = [
    ["/layouts", "Inventory"],
    ["/layouts/document", "Release notes"],
    ["/layouts/dashboard", "Dashboard"],
    ["/layouts/order", "Order"],
    ["/layouts/bars", "Bars"],
    ["/layouts/sign-in", "Sign in"],
  ] as const;
</script>

<Frame currentPath={page.url.pathname}>
  <Header title="Fromage HQ" description="Back office" homeHref="/layouts" themeToggle>
    <nav aria-label="Layouts" class="flex gap-1 overflow-x-auto">
      {#each routes as [href, name] (href)}
        <Link
          {href}
          variant="ghost"
          size="sm"
          class="shrink-0"
          aria-current={page.url.pathname === href ? "page" : undefined}
        >
          {name}
        </Link>
      {/each}
    </nav>
    {#snippet actions()}
      <Link href="/" variant="ghost" size="sm">Playground</Link>
    {/snippet}
  </Header>

  {@render children()}

  <Footer>
    Fromage HQ, back office
    {#snippet trailing()}
      Built from <Link href="/">Privaty UI</Link>
    {/snippet}
  </Footer>
</Frame>
