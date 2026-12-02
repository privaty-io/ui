import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  markup,
  part,
  parts,
  silence,
  stage,
  type Surroundings,
  text,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Alert from "./alert.svelte";
import type { AlertProps } from "./types.js";

const tones = ["neutral", "accent", "info", "positive", "warning", "critical"] as const;

async function alerts(
  instances: AlertProps[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const { container } = await stage(Alert, instances, surroundings);
  return parts(container, "alert");
}

function names(root: HTMLElement): (string | undefined)[] {
  return [...root.querySelectorAll<HTMLElement>("[data-ui]")].map((element) => element.dataset.ui);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Alert", () => {
  it("is a soft info message that is open, with no live region of its own", async () => {
    const [alert] = await alerts([{ title: "Heads up" }]);
    expect(alert.tagName).toBe("DIV");
    expect(alert.dataset.tone).toBe("info");
    expect(alert.dataset.variant).toBe("soft");
    expect(alert.dataset.state).toBe("open");
    expect(alert.hasAttribute("role")).toBe(false);
    expect(alert.hasAttribute("aria-live")).toBe(false);
    expect(alert.querySelector("button")).toBeNull();
  });

  it("has an icon for each status tone, and none for neutral and accent", async () => {
    const rendered = await alerts(tones.map((tone) => ({ tone, title: "Message" })));
    const withIcon = rendered.map((alert) => alert.querySelector("svg") !== null);
    expect(withIcon).toEqual([false, false, true, true, true, true]);
    const classes = rendered.slice(2).map((alert) => alert.querySelector("svg")?.classList.value);
    expect(new Set(classes).size).toBe(4);
    for (const alert of rendered.slice(2)) {
      expect(alert.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("colors every tone, as a wash or on the plain surface", async () => {
    const soft = await alerts(tones.map((tone) => ({ tone, title: "Message" })));
    const washes = new Set(soft.map((alert) => getComputedStyle(alert).backgroundColor));
    const outline = await alerts(tones.map((tone) => ({ tone, variant: "outline", title: "M" })));
    const surfaces = new Set(outline.map((alert) => getComputedStyle(alert).backgroundColor));
    const lines = new Set(outline.map((alert) => getComputedStyle(alert).borderTopColor));
    // Neutral and accent are the same ink in the default theme.
    expect(washes.size).toBeGreaterThanOrEqual(5);
    expect(surfaces.size).toBe(1);
    expect(lines.size).toBeGreaterThanOrEqual(5);
    for (const alert of [...soft, ...outline]) {
      expect(getComputedStyle(alert).borderTopWidth).toBe("1px");
    }
  });

  it("takes another icon, or none at all", async () => {
    const [replaced, removed] = await alerts([
      { title: "Message", icon: Plus },
      { title: "Message", tone: "critical", icon: null },
    ]);
    expect(replaced.querySelector(".lucide-plus")).not.toBeNull();
    expect(removed.querySelector("svg")).toBeNull();
    expect(names(removed)).toEqual(["alert.content", "alert.title"]);
  });
});

describe("Alert content", () => {
  it("lays out a title, a body, or both, with actions under them", async () => {
    const [titleOnly, bodyOnly, both] = await alerts([
      { title: "Import finished", icon: null },
      { children: text("Tip: paste a spreadsheet."), icon: null },
      {
        title: "Your trial ends in 3 days",
        children: text("After that the workspace becomes read-only."),
        actions: markup("<button>Choose a plan</button>"),
        icon: null,
      },
    ]);
    expect(names(titleOnly)).toEqual(["alert.content", "alert.title"]);
    expect(names(bodyOnly)).toEqual(["alert.content", "alert.body"]);
    expect(names(both)).toEqual(["alert.content", "alert.title", "alert.body", "alert.actions"]);
    const body = part(both, "alert.body").getBoundingClientRect();
    expect(body.top).toBeGreaterThanOrEqual(
      part(both, "alert.title").getBoundingClientRect().bottom,
    );
    expect(part(both, "alert.actions").getBoundingClientRect().top).toBeGreaterThan(body.bottom);
  });

  it("takes its title as text or as a snippet", async () => {
    const [alert] = await alerts([{ title: markup("<span>Saved <em>twice</em></span>") }]);
    expect(part(alert, "alert.title").querySelector("em")?.textContent).toBe("twice");
  });

  it("keeps its icon on the first line, however long the text", async () => {
    const [alert] = await alerts(
      [{ title: "A title", children: text("A body that wraps. ".repeat(20)) }],
      { class: "w-60" },
    );
    const icon = part(alert, "alert.icon").getBoundingClientRect();
    const title = part(alert, "alert.title").getBoundingClientRect();
    expect(Math.abs((icon.top + icon.bottom) / 2 - (title.top + title.bottom) / 2)).toBeLessThan(2);
    expect(alert.getBoundingClientRect().height).toBeGreaterThan(title.height * 3);
  });

  it("warns in development when it has nothing to show", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await alerts([{}]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Alert: nothing to show"));
  });
});

describe("Alert and what it is given", () => {
  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      Alert,
      [
        {
          title: "Heads up",
          children: text("Body"),
          dismissible: true,
          id: "notice",
          class: "p-10",
          classes: {
            title: "mark-title",
            body: "mark-body",
            close: "mark-close",
            icon: "mark-icon",
          },
        },
      ],
      { bindRefs: true },
    );
    const alert = part(container, "alert");
    expect(alert.id).toBe("notice");
    expect(refs()).toEqual([alert]);
    expect(getComputedStyle(alert).paddingTop).toBe("40px");
    for (const name of ["title", "body", "close", "icon"]) {
      expect(part(alert, `alert.${name}`).classList.contains(`mark-${name}`)).toBe(true);
    }
  });

  it("takes default props and the name of its close button from config", async () => {
    const screen = await stage(Alert, [{ title: "Gemt" }, { title: "Fejl", tone: "critical" }], {
      config: {
        defaults: { Alert: { tone: "positive", variant: "outline", dismissible: true } },
        labels: { alert: { close: "Luk" } },
      },
    });
    const [fromConfig, own] = parts(screen.container, "alert");
    expect(fromConfig.dataset.tone).toBe("positive");
    expect(fromConfig.dataset.variant).toBe("outline");
    expect(own.dataset.tone).toBe("critical");
    expect(part(fromConfig, "alert.close").getAttribute("aria-label")).toBe("Luk");
  });
});

describe("Alert and a project's tone", () => {
  it("is recolored by a tone the project added", async () => {
    const brand =
      "[--ui-alert-soft:rgb(1,2,3)] [--ui-alert-on-soft:rgb(4,5,6)] [--ui-alert-line:rgb(7,8,9)]";
    const [alert] = await alerts([{ title: "Brand", tone: "brand" as never }], {
      config: { recipes: { alert: { tones: { brand } } } },
    });
    expect(getComputedStyle(alert).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(alert).borderTopColor).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(part(alert, "alert.title")).color).toBe("rgb(4, 5, 6)");
  });
});
