import { afterEach, describe, expect, it } from "vitest";
import { focusInto } from "./focus.js";

let surface: HTMLElement | undefined;

function stage(html: string): HTMLElement {
  surface = document.createElement("div");
  surface.tabIndex = -1;
  surface.innerHTML = html;
  document.body.append(surface);
  return surface;
}

afterEach(() => {
  surface?.remove();
});

const close = '<button data-layer-close data-test="close">Close</button>';
const body = '<div tabindex="0" data-scroll-stop data-test="body">Text</div>';

describe("where focus goes in a surface that has opened", () => {
  it.for([
    [
      "a control after a body that is a stop for scrolling",
      `${close}${body}<button data-test="go">Go</button>`,
      "go",
    ],
    ["the close button, with such a body and nothing else", `${close}${body}`, "close"],
    ["such a body, when it is all there is", body, "body"],
    [
      "the first control, before a close button",
      `<button data-test="go">Go</button>${close}`,
      "go",
    ],
  ] as const)("is %s", ([, html, expected]) => {
    const root = stage(html);
    focusInto(root);
    expect((document.activeElement as HTMLElement).dataset.test).toBe(expected);
  });

  it("is the surface when nothing in it takes focus, and nowhere when none is asked for", () => {
    const root = stage("<p>Text</p>");
    focusInto(root);
    expect(document.activeElement).toBe(root);
    const before = stage(`<button data-test="go">Go</button>`);
    focusInto(before, "none");
    expect(document.activeElement).toBe(root);
    root.remove();
  });
});
