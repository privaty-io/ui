<script lang="ts">
  import { Link } from "@privaty/ui";
  import { Footer, Frame, Header, NavItem, NavList } from "@privaty/ui-layouts";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";

  const { children }: { children: Snippet } = $props();

  const routes = [
    ["/layouts", "Inventory"],
    ["/layouts/document", "Release notes"],
    ["/layouts/dashboard", "Dashboard"],
    ["/layouts/order", "Order"],
    ["/layouts/navigation", "Navigation"],
    ["/layouts/sidebar", "Sidebar"],
    ["/layouts/aside", "Aside"],
    ["/layouts/list-detail", "List and detail"],
    ["/layouts/bars", "Bars"],
    ["/layouts/sign-in", "Sign in"],
  ] as const;
</script>

<Frame currentPath={page.url.pathname}>
  <Header title="Fromage HQ" description="Back office" homeHref="/layouts" themeToggle>
    <!-- In a header the list lies in a row, and the frame has told it the current path. -->
    <NavList aria-label="Layouts" size="sm">
      {#each routes as [href, name] (href)}
        <NavItem {href} match={href === "/layouts" ? "exact" : "prefix"}>{name}</NavItem>
      {/each}
    </NavList>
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
