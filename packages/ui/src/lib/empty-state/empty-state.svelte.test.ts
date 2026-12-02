import Plus from "@lucide/svelte/icons/plus";
import { describe, expect, it } from "vitest";
import { markup, part, px, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import EmptyState from "./empty-state.svelte";
import type { EmptyStateProps } from "./types.js";

async function emptyState(
  props: Partial<EmptyStateProps> = {},
  surroundings?: Surroundings,
): Promise<HTMLElement> {
  const { container } = await stage(EmptyState, [{ title: "No matches", ...props }], surroundings);
  return part(container, "empty-state");
}

const twoActions = markup(
  '<div style="display: contents"><button style="width: 120px">Clear filters</button><button data-test="action"><i class="size-ui-icon inline-block"></i>Import</button></div>',
);

function names(root: HTMLElement): (string | undefined)[] {
  return [...root.children].map((child) => (child as HTMLElement).dataset.ui);
}

describe("EmptyState", () => {
  it("is a centered level 3 heading and nothing else when it has only a title", async () => {
    const root = await emptyState();
    const title = part(root, "empty-state.title");
    expect(title.tagName).toBe("H3");
    expect(title.textContent).toBe("No matches");
    expect(names(root)).toEqual(["empty-state.title"]);
    expect(getComputedStyle(root).textAlign).toBe("center");
    expect(root.dataset.size).toBe("md");
    // It says nothing by itself: what replaced the content announces the change.
    expect(root.hasAttribute("role")).toBe(false);
    expect(root.hasAttribute("aria-live")).toBe(false);
  });

  it("renders its heading at the level it is given", async () => {
    const root = await emptyState({ headingLevel: 2 });
    expect(part(root, "empty-state.title").tagName).toBe("H2");
  });

  it("renders each part it is given, in a fixed order", async () => {
    const root = await emptyState({
      icon: Plus,
      description: "Nothing matches the filters you have set.",
      children: text("Extra"),
      actions: twoActions,
    });
    expect(names(root)).toEqual([
      "empty-state.icon",
      "empty-state.title",
      "empty-state.description",
      "empty-state.content",
      "empty-state.actions",
    ]);
    expect(part(root, "empty-state.description").tagName).toBe("P");
    expect(root.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("takes its title and description as text or as snippets", async () => {
    const root = await emptyState({
      title: markup("<span>No <em>matches</em></span>"),
      description: markup("<span>Try <strong>fewer</strong> filters</span>"),
    });
    expect(part(root, "empty-state.title").querySelector("em")?.textContent).toBe("matches");
    expect(part(root, "empty-state.description").querySelector("strong")?.textContent).toBe(
      "fewer",
    );
  });
});

describe("EmptyState sizes and room", () => {
  it("grows its padding and its icon with its size", async () => {
    const sizes = ["sm", "md", "lg"] as const;
    const padding: number[] = [];
    const icons: (number | undefined)[] = [];
    for (const size of sizes) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const root = await emptyState({ size, icon: Plus }, { class: "w-[600px]" });
      padding.push(px(getComputedStyle(root).paddingTop));
      icons.push(root.querySelector("svg")?.getBoundingClientRect().width);
    }
    expect(padding[0]).toBeLessThan(padding[1]);
    expect(padding[1]).toBeLessThan(padding[2]);
    expect(icons).toEqual([20, 32, 48]);
  });

  it("keeps the size of its icon from the icons of its actions", async () => {
    const root = await emptyState({ size: "lg", icon: Plus, actions: twoActions });
    const inAction = root.querySelector('[data-test="action"] i');
    expect(inAction?.getBoundingClientRect().width).toBe(16);
  });

  it("wraps its description at a maximum width, however wide the room", async () => {
    const root = await emptyState(
      { description: "Suppliers you add show up here. ".repeat(8) },
      { class: "w-[1000px]" },
    );
    const description = part(root, "empty-state.description");
    expect(description.getBoundingClientRect().width).toBe(448);
    expect(description.getBoundingClientRect().height).toBeGreaterThan(30);
  });

  it("wraps its actions when the room is narrow", async () => {
    const root = await emptyState({ size: "sm", actions: twoActions }, { class: "w-40" });
    const actions = part(root, "empty-state.actions");
    const [first, second] = actions.querySelectorAll("button");
    expect(getComputedStyle(actions).flexWrap).toBe("wrap");
    expect(second.getBoundingClientRect().top).toBeGreaterThan(first.getBoundingClientRect().top);
  });
});

describe("EmptyState and what it is given", () => {
  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      EmptyState,
      [
        {
          title: "No matches",
          description: "Try fewer filters.",
          id: "empty",
          class: "p-10",
          classes: { title: "mark-title", description: "mark-description" },
        },
      ],
      { bindRefs: true },
    );
    const root = part(container, "empty-state");
    expect(root.id).toBe("empty");
    expect(refs()).toEqual([root]);
    expect(getComputedStyle(root).paddingTop).toBe("40px");
    expect(part(root, "empty-state.title").classList.contains("mark-title")).toBe(true);
    expect(part(root, "empty-state.description").classList.contains("mark-description")).toBe(true);
  });

  it("takes default props from config", async () => {
    const root = await emptyState(
      {},
      { config: { defaults: { EmptyState: { headingLevel: 4, size: "lg" } } } },
    );
    expect(part(root, "empty-state.title").tagName).toBe("H4");
    expect(root.dataset.size).toBe("lg");
  });
});
