<script lang="ts">
  import { ThemeProvider, Toaster } from "@privaty/ui";
  import { Footer, Frame, Header, NavItem, NavList } from "@privaty/ui-layouts";
  import { page } from "$app/state";
  import "../app.css";

  const { children } = $props();
</script>

<ThemeProvider />
<Toaster />
<Frame currentPath={page.url.pathname}>
  <Header title="Consumer" homeHref="/" themeToggle>
    <NavList aria-label="Site">
      <NavItem href="/" match="exact">Home</NavItem>
    </NavList>
  </Header>
  {@render children()}
  <Footer>Installed from the tarballs</Footer>
</Frame>
