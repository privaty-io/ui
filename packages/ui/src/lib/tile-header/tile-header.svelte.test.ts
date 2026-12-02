import { describe, expect, it } from "vitest";
import { markup, part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import TileHeader from "./tile-header.svelte";
import type { TileHeaderProps } from "./types.js";

async function headers(
  instances: TileHeaderProps[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const { container } = await stage(TileHeader, instances, surroundings);
  return parts(container, "tile-header");
}

const action = markup(
  '<button type="button" style="height: var(--ui-control-height-sm); width: 60px">Add</button>',
);

function middle(element: Element): number {
  const { top, bottom } = element.getBoundingClientRect();
  return (top + bottom) / 2;
}

describe("TileHeader", () => {
  it("renders its title as a level 2 heading, or the level it is given", async () => {
    const [plain, deeper] = await headers([
      { title: "Orders" },
      { title: "Orders", headingLevel: 4 },
    ]);
    const title = part(plain, "tile-header.title");
    expect(title.tagName).toBe("H2");
    expect(title.textContent).toBe("Orders");
    expect(part(deeper, "tile-header.title").tagName).toBe("H4");
  });

  it("works outside a tile, where it is a heading row and nothing more", async () => {
    const screen = await stage(TileHeader, [{ title: "Orders" }]);
    await expect.element(screen.getByRole("heading", { name: "Orders", level: 2 })).toBeVisible();
    expect(part(screen.container, "tile-header").querySelector("p")).toBeNull();
  });

  it("puts the description under the title, in the muted color", async () => {
    const [header] = await headers([{ title: "Orders", description: "This month" }]);
    const title = part(header, "tile-header.title");
    const description = part(header, "tile-header.description");
    expect(description.tagName).toBe("P");
    expect(description.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      title.getBoundingClientRect().bottom,
    );
    expect(getComputedStyle(description).color).not.toBe(getComputedStyle(title).color);
  });
});

describe("TileHeader with actions", () => {
  it("keeps the actions whole at the end, and cuts a long title off", async () => {
    const [header] = await headers(
      [{ title: "A title that is much too long for the room it has", actions: action }],
      { class: "w-48" },
    );
    const root = header;
    const title = part(root, "tile-header.title");
    const actions = part(root, "tile-header.actions");
    expect(getComputedStyle(title).textOverflow).toBe("ellipsis");
    expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
    expect(actions.getBoundingClientRect().width).toBe(60);
    expect(actions.getBoundingClientRect().right).toBe(root.getBoundingClientRect().right);
    expect(Math.abs(middle(actions) - middle(title))).toBeLessThanOrEqual(1);
  });

  it("is as tall with actions as without, a small control either way", async () => {
    const [without, withActions, compact] = await headers(
      [{ title: "Orders" }, { title: "Orders", actions: action }, { title: "Orders" }],
      { class: "[&>*]:mb-0" },
    );
    expect(without?.getBoundingClientRect().height).toBe(28);
    expect(withActions?.getBoundingClientRect().height).toBe(28);
    expect(compact?.getBoundingClientRect().height).toBe(28);
  });
});

describe("TileHeader and what it is given", () => {
  it("takes its title and description as text or as snippets", async () => {
    const [header] = await headers([
      {
        title: markup("<span>Orders <em>12</em></span>"),
        description: markup("<span>Since <strong>May</strong></span>"),
      },
    ]);
    const root = header;
    expect(part(root, "tile-header.title").querySelector("em")?.textContent).toBe("12");
    expect(part(root, "tile-header.description").querySelector("strong")?.textContent).toBe("May");
  });

  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      TileHeader,
      [
        {
          title: "Orders",
          description: "This month",
          id: "orders",
          class: "mb-10",
          classes: { title: "mark-title", description: "mark-description" },
        },
      ],
      { bindRefs: true },
    );
    const root = part(container, "tile-header");
    expect(root.id).toBe("orders");
    expect(refs()).toEqual([root]);
    expect(getComputedStyle(root).marginBottom).toBe("40px");
    // The title's id follows the header's, so a tile can refer to it from the server on.
    expect(part(root, "tile-header.title").id).toBe("orders-title");
    expect(part(root, "tile-header.title").classList.contains("mark-title")).toBe(true);
    expect(part(root, "tile-header.description").classList.contains("mark-description")).toBe(true);
  });

  it("takes its default heading level from config", async () => {
    const [header] = await headers([{ title: "Orders" }], {
      config: { defaults: { TileHeader: { headingLevel: 5 } } },
    });
    expect(part(header, "tile-header.title").tagName).toBe("H5");
  });
});
