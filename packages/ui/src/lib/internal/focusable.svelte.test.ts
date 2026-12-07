import { afterEach, describe, expect, it } from "vitest";
import { hasTabStop, isFocusable, tabStopAround, tabStopsIn } from "./focusable.js";

let root: HTMLElement | undefined;

function build(html: string): HTMLElement {
  root = document.createElement("div");
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

function ids(elements: (HTMLElement | undefined)[]): (string | undefined)[] {
  return elements.map((element) => element?.id);
}

afterEach(() => {
  root?.remove();
});

describe("tabStopsIn", () => {
  it("lists what Tab stops at, in document order", () => {
    const area = build(`
      <a id="link" href="/somewhere">Link</a>
      <a id="no-href">Not a link</a>
      <button id="button">Button</button>
      <button id="disabled" disabled>Disabled</button>
      <input id="input" />
      <input id="hidden" type="hidden" />
      <div id="tabindex" tabindex="0">Focusable</div>
      <div id="script-only" tabindex="-1">By script only</div>
      <span id="plain">Plain</span>
    `);
    expect(ids(tabStopsIn(area))).toEqual(["link", "button", "input", "tabindex"]);
  });

  it("leaves out what is not rendered or is inert", () => {
    const area = build(`
      <button id="shown">Shown</button>
      <button id="gone" style="display: none">Gone</button>
      <div inert><button id="inert">Inert</button></div>
    `);
    expect(ids(tabStopsIn(area))).toEqual(["shown"]);
  });
});

const box = (id: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(`#${id}`);
  if (!found) throw new Error(`no ${id}`);
  return found;
};

describe("hasTabStop", () => {
  it("says whether a box holds something Tab stops at, and leaves out what is inert inside it", () => {
    build(`
      <div id="held"><button>One</button></div>
      <div id="none"><p>Text</p><div inert><button>Inert</button></div></div>
    `);
    expect([hasTabStop(box("held")), hasTabStop(box("none"))]).toEqual([true, false]);
  });

  it("asks a box under a modal as if the page took input", () => {
    const page = build(`
      <div id="held"><button>One</button></div>
      <div id="none"><p>Text</p></div>
    `);
    page.inert = true;
    expect([hasTabStop(box("held")), hasTabStop(box("none"))]).toEqual([true, false]);
    expect(tabStopsIn(box("held"))).toEqual([]);
    page.inert = false;
    box("held").inert = true;
    expect(hasTabStop(box("held"))).toBe(true);
  });
});

describe("isFocusable", () => {
  it("is true for what takes focus as it is", () => {
    const area = build(`
      <main id="main"></main>
      <div id="marked" tabindex="-1"></div>
      <button id="button"></button>
      <button id="disabled" disabled></button>
    `);
    const answer = (id: string): boolean =>
      isFocusable(area.querySelector(`#${id}`) as HTMLElement);
    expect(answer("main")).toBe(false);
    expect(answer("marked")).toBe(true);
    expect(answer("button")).toBe(true);
    expect(answer("disabled")).toBe(false);
  });
});

describe("tabStopAround", () => {
  it("is the next stop after the element, skipping what is inside it", () => {
    const area = build(`
      <button id="before">Before</button>
      <div id="leaving"><button id="inside">Inside</button></div>
      <button id="after">After</button>
    `);
    const leaving = area.querySelector("#leaving") as HTMLElement;
    expect(tabStopAround(leaving)?.id).toBe("after");
  });

  it("is the stop before it when nothing follows", () => {
    // Everything else in the test page comes before this, so nothing follows the element.
    const area = build(`
      <button id="before">Before</button>
      <div id="leaving"><button id="inside">Inside</button></div>
    `);
    const leaving = area.querySelector("#leaving") as HTMLElement;
    expect(tabStopAround(leaving)?.id).toBe("before");
  });
});
