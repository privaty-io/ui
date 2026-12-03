import { afterEach, describe, expect, it, vi } from "vitest";
import { countFromVisual, fakeViewport } from "../layers/keyboard.fixture.js";
import { visibleFrame } from "./visible-frame.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("visibleFrame", () => {
  it("is the whole viewport while nothing has made it smaller, and measures nothing", () => {
    const append = vi.spyOn(document.documentElement, "append");
    const frame = visibleFrame();
    expect([frame.x, frame.y, frame.originX, frame.originY]).toEqual([0, 0, 0, 0]);
    expect([frame.width, frame.height]).toEqual([
      window.visualViewport?.width,
      window.visualViewport?.height,
    ]);
    expect(append).not.toHaveBeenCalled();
  });

  it("is where the visual viewport says, where places count from the layout viewport", () => {
    fakeViewport().resize(400, 120);
    const frame = visibleFrame();
    expect([frame.y, frame.height, frame.originY]).toEqual([120, 400, 0]);
    expect(document.documentElement.lastElementChild).toBe(document.body);
  });

  it("starts at zero where places count from the visual viewport, as in WebKit", () => {
    const view = fakeViewport();
    view.resize(400, 120);
    countFromVisual(view);
    const frame = visibleFrame();
    expect([frame.y, frame.height, frame.originY]).toEqual([0, 400, -120]);
  });

  it("still starts at zero when iOS has panned past the end of the page", () => {
    const view = fakeViewport();
    view.resize(400, 120);
    countFromVisual(view, 97);
    const frame = visibleFrame();
    expect([frame.y, frame.height, frame.originY]).toEqual([0, 400, -217]);
  });
});
