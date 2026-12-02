import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import "../testing/tailwind.css";
import ThemeProvider from "./theme-provider.svelte";
import { readThemeCookie, theme, withThemeDefaults, writeThemeCookie } from "./theme.svelte.js";

const root = document.documentElement;
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

function clearCookie(name: string): void {
  document.cookie = `${name}=; Path=/; Max-Age=0`;
}

afterEach(() => {
  // Unmounted first: a provider that is still in the page would send the reset below through
  // a theme switch of its own.
  cleanup();
  theme.configure(withThemeDefaults());
  theme.preference = "system";
  clearCookie("theme-preference");
  clearCookie("look");
  delete root.dataset.theme;
  delete root.dataset.themePreference;
});

describe("ThemeProvider", () => {
  it("puts the resolved theme and the preference on the root element", async () => {
    await render(ThemeProvider);
    expect(root.dataset.themePreference).toBe("system");
    expect(root.dataset.theme).toBe(systemTheme);
    expect(theme.resolved).toBe(systemTheme);
  });

  it("applies and stores a new preference", async () => {
    await render(ThemeProvider);
    const other = systemTheme === "dark" ? "light" : "dark";

    theme.preference = other;

    await expect.poll(() => root.dataset.theme).toBe(other);
    expect(root.dataset.themePreference).toBe(other);
    expect(theme.resolved).toBe(other);
    expect(readThemeCookie()).toBe(other);
    expect(getComputedStyle(root).colorScheme).toBe(other);
  });

  it("stores system as the absence of the cookie", async () => {
    await render(ThemeProvider);
    theme.preference = "dark";
    await expect.poll(() => document.cookie).toContain("theme-preference=dark");

    theme.preference = "system";

    await expect.poll(() => document.cookie).not.toContain("theme-preference");
    expect(root.dataset.themePreference).toBe("system");
  });

  it("restores a stored preference", async () => {
    writeThemeCookie("look", "dark");
    await render(ThemeProvider, { cookie: "look" });
    expect(theme.preference).toBe("dark");
    expect(root.dataset.theme).toBe("dark");
  });
});

describe("ThemeProvider with a project's themes", () => {
  it("selects, stores and restores a project's own theme", async () => {
    const themes = ["light", "dark", "sepia"];
    const first = await render(ThemeProvider, { themes });
    theme.preference = "sepia";
    await expect.poll(() => root.dataset.theme).toBe("sepia");
    expect(readThemeCookie("theme-preference", themes)).toBe("sepia");
    expect(theme.preferences).toEqual(["system", "light", "dark", "sepia"]);

    await first.unmount();
    await render(ThemeProvider, { themes });
    expect(theme.preference).toBe("sepia");
  });

  it("resolves system to the project's pair of themes", async () => {
    await render(ThemeProvider, {
      themes: ["brand-light", "brand-dark"],
      systemLight: "brand-light",
      systemDark: "brand-dark",
    });
    expect(root.dataset.theme).toBe(`brand-${systemTheme}`);
  });

  it("treats a stored name that is not one of the themes as system", async () => {
    writeThemeCookie("theme-preference", "sepia");
    await render(ThemeProvider);
    expect(theme.preference).toBe("system");
    expect(root.dataset.themePreference).toBe("system");
  });
});
