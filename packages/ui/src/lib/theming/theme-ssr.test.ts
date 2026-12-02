import { describe, expect, it } from "vitest";
import { themeHtmlAttributes, themeInitScript } from "./theme-ssr.js";
import { parseThemePreference, readThemeCookie } from "./theme.svelte.js";
import type { ThemeOptions } from "./types.js";

describe("parseThemePreference", () => {
  it("keeps a known theme and turns everything else into system", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("sepia")).toBe("system");
    expect(parseThemePreference("")).toBe("system");
    expect(parseThemePreference(new Map<string, string>().get("theme-preference"))).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("knows a project's themes when given them", () => {
    expect(parseThemePreference("sepia", ["light", "dark", "sepia"])).toBe("sepia");
  });
});

describe("readThemeCookie", () => {
  it("is system on the server", () => {
    expect(readThemeCookie()).toBe("system");
  });
});

describe("themeHtmlAttributes", () => {
  it("leaves the theme to the stylesheet for system", () => {
    expect(themeHtmlAttributes("system")).toBe('data-theme-preference="system"');
  });

  it("sets the theme and the preference for a chosen theme", () => {
    expect(themeHtmlAttributes("dark")).toBe('data-theme="dark" data-theme-preference="dark"');
  });

  it("cannot break out of the attribute", () => {
    expect(themeHtmlAttributes('x" onload="alert(1)')).not.toContain('" onload="');
  });
});

interface FakePage {
  dataset: Record<string, string>;
  removed: boolean;
}

function run(script: string, cookie: string, prefersDark: boolean, stamped?: string): FakePage {
  const page: FakePage = {
    dataset: stamped === undefined ? {} : { theme: stamped },
    removed: false,
  };
  const document = {
    documentElement: { dataset: page.dataset },
    cookie,
    currentScript: {
      remove: () => {
        page.removed = true;
      },
    },
  };
  const window = { matchMedia: () => ({ matches: prefersDark }) };
  // The script is our own source: this is how a browser would run it.
  // oxlint-disable-next-line typescript/no-implied-eval, no-new-func
  const execute = new Function("document", "window", script) as (...globals: unknown[]) => void;
  execute(document, window);
  return page;
}

describe("themeInitScript", () => {
  const script = themeInitScript();

  it("resolves system from the operating system when nothing is stored", () => {
    expect(run(script, "", true).dataset).toEqual({ theme: "dark", themePreference: "system" });
    expect(run(script, "", false).dataset).toEqual({ theme: "light", themePreference: "system" });
  });

  it("uses the stored theme whatever the operating system says", () => {
    expect(run(script, "a=1; theme-preference=light; b=2", true).dataset).toEqual({
      theme: "light",
      themePreference: "light",
    });
  });

  it("treats an unknown stored value as system", () => {
    expect(run(script, "theme-preference=sepia", false).dataset.themePreference).toBe("system");
    expect(run(script, "theme-preference=%E0%A4%A", false).dataset.themePreference).toBe("system");
  });

  it("does nothing when the server already set the theme, and removes itself either way", () => {
    const page = run(script, "theme-preference=light", true, "dark");
    expect(page.dataset).toEqual({ theme: "dark" });
    expect(page.removed).toBe(true);
    expect(run(script, "", false).removed).toBe(true);
  });

  it("follows a project's themes, system pair and cookie", () => {
    const options: ThemeOptions = {
      themes: ["brand-light", "brand-dark", "sepia"],
      systemLight: "brand-light",
      systemDark: "brand-dark",
      cookie: "look",
    };
    const custom = themeInitScript(options);
    expect(run(custom, "", true).dataset.theme).toBe("brand-dark");
    expect(run(custom, "look=sepia", true).dataset.theme).toBe("sepia");
    expect(run(custom, "theme-preference=sepia", false).dataset.theme).toBe("brand-light");
  });

  it("cannot end the script element it is placed in", () => {
    const hostile = themeInitScript({ themes: ["</script><script>alert(1)"] });
    expect(hostile).not.toContain("</script>");
  });
});
