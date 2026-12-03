import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { dialogPage } from "../dialog/dialog.fixture.js";
import { sheetPage } from "../sheet/sheet.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { countFromVisual, fakeViewport, onIos, published } from "./keyboard.fixture.js";

afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await pointerAway();
});

describe("the visual viewport, while a modal is open", () => {
  it("is published with its place, through resizing and panning", async () => {
    const view = fakeViewport();
    const page = await sheetPage();
    expect(published()).toEqual(["700px", "0px"]);
    view.resize(400);
    expect(published()).toEqual(["400px", "0px"]);
    view.pan(120);
    expect(published()).toEqual(["400px", "120px"]);
    view.resize(700, 0);
    expect(published()).toEqual(["700px", "0px"]);
    page.set(false);
    await expect.poll(published).toEqual(["", ""]);
  });

  // A surface placed by the smaller number stands above the screen by the difference.
  it("is published where a fixed element has to stand, which iOS can say too little of", async () => {
    const view = fakeViewport();
    await sheetPage();
    countFromVisual(view, 97);
    view.resize(400, 346);
    expect(published()).toEqual(["400px", "443px"]);
  });

  it("is read again a moment later, for a browser that reports its place late", async () => {
    const view = fakeViewport();
    await sheetPage();
    view.resize(400);
    view.offsetTop = 90;
    await expect.poll(published).toEqual(["400px", "90px"]);
  });

  it("is not published while the page is zoomed by pinching", async () => {
    const view = fakeViewport();
    await sheetPage();
    view.scale = 2;
    view.resize(350, 40);
    expect(published()).toEqual(["", ""]);
  });
});

describe("the field that has focus in a modal", () => {
  it("is kept in sight inside what scrolls when the keyboard comes", async () => {
    const view = fakeViewport();
    const page = await sheetPage({ content: "deep" });
    const field = page.get("deep");
    const body = page.get("body");
    field.focus({ preventScroll: true });
    body.scrollTop = 0;
    expect(field.getBoundingClientRect().top).toBeGreaterThan(body.getBoundingClientRect().bottom);
    view.resize(300);
    expect(page.surface().getBoundingClientRect().height).toBeLessThanOrEqual(300);
    const box = body.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    expect(rect.bottom).toBeLessThanOrEqual(box.bottom);
    expect(rect.top).toBeGreaterThanOrEqual(box.top);
  });

  it("is looked for again when the surface has taken its place, which a transition delays", async () => {
    const view = fakeViewport();
    const page = await sheetPage({ content: "deep" });
    const field = page.get("deep");
    const body = page.get("body");
    field.focus({ preventScroll: true });
    view.resize(300);
    // A surface that is still on its way has nothing to scroll yet.
    body.scrollTop = 0;
    const ended = new TransitionEvent("transitionend", { bubbles: true, propertyName: "bottom" });
    page.surface().dispatchEvent(ended);
    const box = body.getBoundingClientRect();
    expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
  });
});

describe("a modal on iOS, where a panned page ends in bare page above the keyboard", () => {
  it("puts focus on a field without the panning, on its way there", async () => {
    onIos();
    fakeViewport();
    const page = await sheetPage({ content: "field" });
    const field = page.get("field");
    const focus = vi.spyOn(field, "focus");
    expect(document.activeElement).toBe(page.surface());
    const leaving = new FocusEvent("focusout", { bubbles: true, relatedTarget: field });
    page.surface().dispatchEvent(leaving);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(document.activeElement).toBe(field);
  });

  it("takes focus that the keyboard's own button dropped back to the surface", async () => {
    onIos();
    fakeViewport();
    const page = await sheetPage({ content: "field" });
    page.get("field").focus();
    page.get("field").blur();
    await expect.poll(() => document.activeElement).toBe(page.surface());
  });

  it("leaves focus to the browser everywhere else", async () => {
    fakeViewport();
    const page = await sheetPage({ content: "field" });
    const field = page.get("field");
    const focus = vi.spyOn(field, "focus");
    const leaving = new FocusEvent("focusout", { bubbles: true, relatedTarget: field });
    page.surface().dispatchEvent(leaving);
    expect(focus).not.toHaveBeenCalled();
    field.focus();
    field.blur();
    await Promise.resolve();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("a dialog, which stands inside its backdrop", () => {
  it("has focus put on its field without the panning, on iOS", async () => {
    onIos();
    fakeViewport().resize(400, 120);
    const page = await dialogPage({ initial: true });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    expect(published()).toEqual(["400px", "120px"]);
    const field = page.get("first");
    page.get("done").focus();
    const focus = vi.spyOn(field, "focus");
    const leaving = new FocusEvent("focusout", { bubbles: true, relatedTarget: field });
    page.get("done").dispatchEvent(leaving);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });
});
