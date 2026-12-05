import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag } from "../testing/html.fixture.js";
import { toast } from "./toast.js";
import Toaster from "./toaster.svelte";
import type { ToasterProps } from "./types.js";

const ToasterOf = Toaster as unknown as Component<ToasterProps>;

describe("a toaster on the server", () => {
  it("is an empty, named region, whatever was raised while rendering", () => {
    toast("Saved");
    const { body } = render(ToasterOf, { props: {} });
    const region = tag(body, 'data-ui="toaster"');
    expect([
      region.startsWith("<section"),
      attribute(region, "popover"),
      attribute(region, "aria-label"),
      attribute(region, "aria-keyshortcuts"),
      attribute(region, "data-placement"),
      attribute(region, "data-layer-exempt"),
    ]).toEqual([true, "manual", "Notifications (F8)", "F8", "bottom-end", ""]);
    expect(body).toContain('data-ui="toaster.list"');
    expect(body).not.toContain('data-ui="toast"');
  });

  it("names no key when it has none", () => {
    const { body } = render(ToasterOf, { props: { hotkey: null, placement: "top" } });
    const region = tag(body, 'data-ui="toaster"');
    expect([
      attribute(region, "aria-label"),
      attribute(region, "aria-keyshortcuts"),
      attribute(region, "data-placement"),
    ]).toEqual(["Notifications", undefined, "top"]);
  });
});
