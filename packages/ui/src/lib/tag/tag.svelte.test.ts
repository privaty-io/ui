import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import {
  part,
  parts,
  pointerAway,
  stage,
  type Surroundings,
  text,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Tag from "./tag.svelte";
import type { TagProps } from "./types.js";

async function tags(
  instances: Partial<TagProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => Object.assign({ children: text("Denmark") }, instance));
  const { container } = await stage(Tag, props, surroundings);
  return parts(container, "tag");
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Tag", () => {
  it("is a span with its label and nothing to press", async () => {
    const [tag] = await tags([{ icon: Plus }]);
    expect(tag.tagName).toBe("SPAN");
    expect(part(tag, "tag.label").tagName).toBe("SPAN");
    expect(part(tag, "tag.label").textContent).toBe("Denmark");
    expect(tag.querySelector("button")).toBeNull();
    expect(tag.dataset.removable).toBeUndefined();
    expect(tag.dataset.size).toBeUndefined();
    expect(tag.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(tag).borderTopWidth).toBe("1px");
  });

  it("has a remove button named after it when it can be removed", async () => {
    const screen = await stage(Tag, [{ children: text("Denmark"), onremove: vi.fn<() => void>() }]);
    const tag = part(screen.container, "tag");
    expect(tag.dataset.removable).toBe("");
    expect(part(tag, "tag.remove").getAttribute("type")).toBe("button");
    await expect
      .element(screen.getByRole("button", { name: "Remove Denmark", exact: true }))
      .toBeInTheDocument();
  });

  it("asks to be removed on click, Enter, Space, Backspace and Delete", async () => {
    const onremove = vi.fn<() => void>();
    const [tag] = await tags([{ onremove }]);
    const remove = part(tag, "tag.remove");
    await userEvent.click(remove);
    remove.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{Backspace}");
    await userEvent.keyboard("{Delete}");
    expect(onremove).toHaveBeenCalledTimes(5);
    // It does not remove itself: the list that holds it does.
    expect(tag.isConnected).toBe(true);
  });

  it("is dimmed and cannot be removed when disabled", async () => {
    const onremove = vi.fn<() => void>();
    const [tag] = await tags([{ disabled: true, onremove }]);
    const remove = part(tag, "tag.remove");
    expect(tag.dataset.disabled).toBe("");
    expect(getComputedStyle(tag).opacity).toBe("0.5");
    remove.focus();
    expect(document.activeElement).not.toBe(remove);
    remove.click();
    expect(onremove).not.toHaveBeenCalled();
  });
});

describe("Tag sizes", () => {
  it("fits inside a control of the same size, and follows density without one", async () => {
    const [plain, small, medium, large] = await tags([
      {},
      { size: "sm" },
      { size: "md" },
      { size: "lg" },
    ]);
    const heights = [plain, small, medium, large].map((tag) => tag.getBoundingClientRect().height);
    expect(heights).toEqual([28, 20, 28, 36]);
    const [compact] = await tags([{}], { density: "compact" });
    expect(compact.getBoundingClientRect().height).toBe(20);
  });

  it("never sets its text under the smallest text size", async () => {
    const [small, large] = await tags([{ size: "sm" }, { size: "lg" }]);
    expect(getComputedStyle(small).fontSize).toBe("12px");
    expect(getComputedStyle(large).fontSize).toBe("16px");
  });

  it("cuts long text off at its maximum width, and keeps the remove button whole", async () => {
    const [tag] = await tags([
      {
        children: text("A very long label that does not fit"),
        style: "--ui-tag-max-width: 120px",
        onremove: vi.fn<() => void>(),
      },
    ]);
    const label = part(tag, "tag.label");
    const remove = part(tag, "tag.remove");
    expect(tag.getBoundingClientRect().width).toBe(120);
    expect(getComputedStyle(label).textOverflow).toBe("ellipsis");
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(remove.getBoundingClientRect().width).toBe(remove.getBoundingClientRect().height);
  });

  it("gives the remove button a hit area of at least the minimum target", async () => {
    const [tag] = await tags([{ size: "sm", onremove: vi.fn<() => void>() }]);
    const remove = part(tag, "tag.remove");
    expect(getComputedStyle(remove, "::after").minHeight).toBe("24px");
    expect(getComputedStyle(remove, "::after").minWidth).toBe("24px");
    expect(remove.classList.contains("pointer-coarse:after:min-h-ui-hit")).toBe(true);
  });
});

describe("Tags in a row", () => {
  it("wrap onto the next line whole, when the room runs out", async () => {
    const six = Array.from({ length: 6 }, () => ({}));
    const rendered = await tags(six, { class: "flex w-60 flex-wrap gap-1" });
    const boxes = rendered.map((tag) => tag.getBoundingClientRect());
    expect(new Set(boxes.map((box) => box.top)).size).toBeGreaterThan(1);
    expect(new Set(boxes.map((box) => Math.round(box.height))).size).toBe(1);
    expect(new Set(boxes.map((box) => Math.round(box.width))).size).toBe(1);
  });
});

describe("a pressable Tag", () => {
  it("has a button for its label when it has a click handler, with remove beside it", async () => {
    const onclick = vi.fn<() => void>();
    const onremove = vi.fn<() => void>();
    const { container, refs } = await stage(
      Tag,
      [{ children: text("Country: Denmark"), onclick, onremove, "aria-haspopup": "dialog" }],
      { bindRefs: true },
    );
    const tag = part(container, "tag");
    const label = part(tag, "tag.label");
    expect(label.tagName).toBe("BUTTON");
    expect(label.getAttribute("type")).toBe("button");
    expect(label.getAttribute("aria-haspopup")).toBe("dialog");
    expect(tag.hasAttribute("aria-haspopup")).toBe(false);
    expect(refs()).toEqual([label]);
    expect(label.contains(part(tag, "tag.remove"))).toBe(false);
    label.click();
    expect(onclick).toHaveBeenCalledTimes(1);
    expect(onremove).not.toHaveBeenCalled();
  });

  it("has a link for its label when it has an href", async () => {
    const [tag, disabled] = await tags([{ href: "/countries/dk" }, { href: "/x", disabled: true }]);
    const label = part(tag, "tag.label");
    expect(label.tagName).toBe("A");
    expect(label.getAttribute("href")).toBe("/countries/dk");
    const off = part(disabled, "tag.label");
    expect(off.hasAttribute("href")).toBe(false);
    expect(off.getAttribute("role")).toBe("link");
    expect(off.getAttribute("aria-disabled")).toBe("true");
  });

  it("cannot be pressed when disabled", async () => {
    const onclick = vi.fn<() => void>();
    const [tag] = await tags([{ onclick, disabled: true }]);
    part(tag, "tag.label").click();
    expect(onclick).not.toHaveBeenCalled();
  });
});

describe("Tag and what it is given", () => {
  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      Tag,
      [
        {
          children: text("Denmark"),
          id: "country",
          class: "uppercase",
          classes: { label: "mark-label", remove: "mark-remove" },
          onremove: vi.fn<() => void>(),
        },
      ],
      { bindRefs: true },
    );
    const tag = part(container, "tag");
    expect(tag.id).toBe("country");
    expect(refs()).toEqual([tag]);
    expect(getComputedStyle(tag).textTransform).toBe("uppercase");
    expect(part(tag, "tag.label").id).toBe("country-label");
    expect(part(tag, "tag.label").classList.contains("mark-label")).toBe(true);
    expect(part(tag, "tag.remove").classList.contains("mark-remove")).toBe(true);
  });

  it("is recolored by its tokens on one instance", async () => {
    const [tag] = await tags([
      { style: "--ui-tag-background: rgb(1, 2, 3); --ui-tag-text: rgb(4, 5, 6)" },
    ]);
    expect(getComputedStyle(tag).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(tag).color).toBe("rgb(4, 5, 6)");
  });

  it("takes its default size and the word for removing from config", async () => {
    const screen = await stage(
      Tag,
      [{ children: text("Danmark"), onremove: vi.fn<() => void>() }],
      {
        config: { defaults: { Tag: { size: "lg" } }, labels: { tag: { remove: "Fjern" } } },
      },
    );
    expect(part(screen.container, "tag").dataset.size).toBe("lg");
    await expect
      .element(screen.getByRole("button", { name: "Fjern Danmark", exact: true }))
      .toBeInTheDocument();
  });
});
