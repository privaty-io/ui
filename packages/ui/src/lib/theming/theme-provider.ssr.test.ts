import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import ThemeProvider from "./theme-provider.svelte";
import { theme } from "./theme.svelte.js";

describe("ThemeProvider on the server", () => {
  it("renders nothing visible and puts the pre-paint script in the head", () => {
    const { body, head } = render(ThemeProvider);
    expect(body.replaceAll(/<!--.*?-->/gu, "")).toBe("");
    expect(head).toContain("<script>");
    expect(head).toContain('"theme-preference="');
  });

  it("gives the script the provider's themes and cookie", () => {
    const { head } = render(ThemeProvider, {
      props: { themes: ["light", "dark", "sepia"], cookie: "look" },
    });
    expect(head).toContain('"look="');
    expect(head).toContain('["light","dark","sepia"]');
  });

  it("leaves the script out when asked to", () => {
    const { head } = render(ThemeProvider, { props: { headScript: false } });
    expect(head).not.toContain("<script>");
  });

  it("does not know the resolved theme, and cannot be given a preference", () => {
    expect(theme.resolved).toBeUndefined();
    expect(theme.preference).toBe("system");
  });
});
