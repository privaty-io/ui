import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { part, parts, silence, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Fixture from "./theme-toggle.fixture.svelte";
import ThemeToggle from "./theme-toggle.svelte";
import { theme, withThemeDefaults } from "./theme.svelte.js";

const root = document.documentElement;

function shown(toggle: HTMLElement, name: string): (string | undefined)[] {
  return parts(toggle, name)
    .filter((element) => getComputedStyle(element).display !== "none")
    .map((element) => element.dataset.preference);
}

afterEach(() => {
  vi.restoreAllMocks();
  // Unmounted first: a provider that is still in the page would send the reset below through
  // a theme switch of its own.
  cleanup();
  theme.configure(withThemeDefaults());
  theme.preference = "system";
  document.cookie = "theme-preference=; Path=/; Max-Age=0";
  delete root.dataset.theme;
  delete root.dataset.themePreference;
});

describe("ThemeToggle", () => {
  it("is an icon button named by its label and described by the current preference", async () => {
    const screen = await render(Fixture);
    const toggle = part(screen.container, "theme-toggle");
    expect(toggle.tagName).toBe("BUTTON");
    expect(toggle.getAttribute("type")).toBe("button");
    expect(toggle.dataset.variant).toBe("ghost");
    expect(toggle.getAttribute("aria-label")).toBe("Switch theme");
    expect(toggle.getAttribute("aria-describedby")).toBe(
      part(toggle, "theme-toggle.description").id,
    );
    await expect.element(screen.getByRole("button", { name: "Switch theme" })).toBeVisible();
    await expect
      .element(screen.getByRole("button", { name: "Switch theme" }))
      .toHaveAccessibleDescription("System");
  });

  it("renders an icon for every preference and shows the current one", async () => {
    const { container } = await render(Fixture);
    const toggle = part(container, "theme-toggle");
    expect(parts(toggle, "theme-toggle.icon").map((icon) => icon.dataset.preference)).toEqual([
      "system",
      "light",
      "dark",
    ]);
    await expect.poll(() => shown(toggle, "theme-toggle.icon")).toEqual(["system"]);
    expect(shown(toggle, "theme-toggle.label")).toEqual(["system"]);
  });
});

describe("ThemeToggle and the preference", () => {
  it("steps through the preferences on click and from the keyboard", async () => {
    const screen = await render(Fixture);
    const toggle = part(screen.container, "theme-toggle");

    toggle.click();
    await expect.poll(() => root.dataset.themePreference).toBe("light");
    await expect.poll(() => shown(toggle, "theme-toggle.icon")).toEqual(["light"]);
    await expect
      .element(screen.getByRole("button", { name: "Switch theme" }))
      .toHaveAccessibleDescription("Light");

    toggle.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => root.dataset.themePreference).toBe("dark");
    await userEvent.keyboard(" ");
    await expect.poll(() => root.dataset.themePreference).toBe("system");
    expect(theme.preference).toBe("system");
  });

  it("follows a preference that is set somewhere else", async () => {
    const { container } = await render(Fixture);
    const toggle = part(container, "theme-toggle");
    theme.preference = "dark";
    await expect.poll(() => shown(toggle, "theme-toggle.icon")).toEqual(["dark"]);
    expect(shown(toggle, "theme-toggle.label")).toEqual(["dark"]);
  });

  it("steps into a project's theme, and shows the icon given for it", async () => {
    const { container } = await render(Fixture, {
      themes: ["light", "dark", "sepia"],
      icons: { sepia: Plus },
    });
    const toggle = part(container, "theme-toggle");
    theme.preference = "dark";
    await expect.poll(() => root.dataset.themePreference).toBe("dark");
    toggle.click();
    await expect.poll(() => root.dataset.themePreference).toBe("sepia");
    // No selector in the recipe knows this theme, so script marks its icon.
    await expect.poll(() => shown(toggle, "theme-toggle.icon")).toEqual(["sepia"]);
    expect(shown(toggle, "theme-toggle.label")).toEqual(["sepia"]);
    expect(part(toggle, "theme-toggle.description").textContent).toContain("sepia");
  });
});

describe("ThemeToggle and what it is given", () => {
  it("warns in development when the current theme has no icon", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await render(Fixture, { themes: ["light", "dark", "sepia"] });
    theme.preference = "sepia";
    await expect
      .poll(() => warn.mock.calls.flat().join(" "))
      .toContain('ThemeToggle: no icon for the "sepia" theme');
  });

  it("runs the page's click handler first, which can keep it from stepping", async () => {
    const onclick = vi.fn((event: MouseEvent) => {
      event.preventDefault();
    });
    const { container } = await render(Fixture, { onclick });
    part(container, "theme-toggle").click();
    expect(onclick).toHaveBeenCalledTimes(1);
    expect(theme.preference).toBe("system");
  });

  it("takes a label, the props of an icon button, and its ref", async () => {
    const { container, refs } = await stage(
      ThemeToggle,
      [{ label: "Udseende", variant: "secondary", size: "lg", id: "look" }],
      { bindRefs: true },
    );
    const toggle = part(container, "theme-toggle");
    expect(toggle.getAttribute("aria-label")).toBe("Udseende");
    expect(toggle.dataset.variant).toBe("secondary");
    expect(toggle.getBoundingClientRect().height).toBe(44);
    expect(toggle.id).toBe("look");
    expect(refs()).toEqual([toggle]);
  });

  it("takes its words, icons and default props from config", async () => {
    const { container } = await stage(ThemeToggle, [{}], {
      config: {
        labels: { themeToggle: { label: "Skift tema", system: "Systemets" } },
        icons: { themeSystem: Plus },
        defaults: { ThemeToggle: { variant: "primary" } },
      },
    });
    const toggle = part(container, "theme-toggle");
    expect(toggle.getAttribute("aria-label")).toBe("Skift tema");
    expect(toggle.dataset.variant).toBe("primary");
    expect(part(toggle, "theme-toggle.description").textContent).toContain("Systemets");
    expect(part(toggle, "theme-toggle.icon").querySelector(".lucide-plus")).not.toBeNull();
  });
});
