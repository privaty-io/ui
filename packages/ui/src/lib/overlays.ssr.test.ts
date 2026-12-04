import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Plus from "@lucide/svelte/icons/plus";
import ConfirmPage from "./confirm-dialog/confirm-dialog.fixture.svelte";
import DialogPage from "./dialog/dialog.fixture.svelte";
import DrawerPage from "./drawer/drawer.fixture.svelte";
import IconButton from "./icon-button/icon-button.svelte";
import MenuPage from "./menu/menu.fixture.svelte";
import PopoverPage from "./popover/popover.fixture.svelte";
import ViewportPage from "./presentation/viewport.fixture.svelte";
import SheetPage from "./sheet/sheet.fixture.svelte";
import { attribute, tag } from "./testing/html.fixture.js";
import TooltipPage from "./tooltip/tooltip.fixture.svelte";

// What a server sends for an overlay: its trigger, wired and saying that nothing is open, and
// none of its content. A layer can only open in a browser.

describe("a popover on the server", () => {
  it.for([false, true])("renders its trigger and no panel (open: %s)", (initial) => {
    const { body } = render(PopoverPage, { props: { initial, popover: { keepMounted: true } } });
    const trigger = tag(body, 'data-test="trigger"');
    expect(attribute(trigger, "aria-haspopup")).toBe("dialog");
    expect(attribute(trigger, "aria-expanded")).toBe(String(initial));
    expect(body).not.toContain('data-ui="popover"');
    expect(body).not.toContain('data-test="first"');
  });
});

describe("a menu on the server", () => {
  it("renders its trigger and none of its items, kept mounted or not", () => {
    const { body } = render(MenuPage, { props: { menu: { keepMounted: true } } });
    const trigger = tag(body, 'data-test="trigger"');
    expect(attribute(trigger, "aria-haspopup")).toBe("menu");
    expect(attribute(trigger, "aria-expanded")).toBe("false");
    expect(trigger).not.toContain("aria-controls");
    expect(body).not.toContain('role="menu"');
    expect(body).not.toContain('data-ui="menu-item"');
    expect(body).not.toContain("popover=");
  });
});

describe("a tooltip on the server", () => {
  it("renders the trigger with the text it is described by, and no bubble", () => {
    const { body } = render(TooltipPage, { props: {} });
    const trigger = tag(body, 'data-test="first"');
    const id = attribute(trigger, "aria-describedby");
    expect(id).toBeDefined();
    const text = tag(body, `id="${id ?? ""}"`);
    expect(text).toContain("hidden");
    expect(body).toContain("Saves the page");
    expect(body).not.toContain('data-ui="tooltip"');
    expect(body).not.toContain('role="tooltip"');
  });

  it("renders nothing of the attachment form: it arrives with the script", () => {
    const { body } = render(TooltipPage, { props: {} });
    const second = tag(body, 'data-test="second"');
    expect(attribute(second, "aria-description")).toBeUndefined();
    expect(body).not.toContain("Copy link");
  });

  it("renders an icon button with its name and no bubble", () => {
    const { body } = render(IconButton, { props: { icon: Plus, label: "Add row" } });
    expect(attribute(tag(body, 'data-ui="icon-button"'), "aria-label")).toBe("Add row");
    expect(body).not.toContain('data-ui="tooltip"');
  });
});

describe("a modal on the server", () => {
  it.for([false, true])("renders a dialog's trigger and no surface (open: %s)", (initial) => {
    const { body } = render(DialogPage, { props: { initial, dialog: { keepMounted: true } } });
    const trigger = tag(body, 'data-test="trigger"');
    expect(attribute(trigger, "aria-haspopup")).toBe("dialog");
    expect(attribute(trigger, "aria-expanded")).toBe(String(initial));
    expect(body).not.toContain('data-ui="dialog');
    expect(body).not.toContain('data-test="first"');
    expect(body).not.toContain("popover=");
  });

  it("renders a drawer's trigger and no panel", () => {
    const { body } = render(DrawerPage, { props: { drawer: { keepMounted: true } } });
    expect(attribute(tag(body, 'data-test="trigger"'), "aria-haspopup")).toBe("dialog");
    expect(body).not.toContain('data-ui="drawer');
  });

  it("renders a confirm dialog's trigger and no question", () => {
    const { body } = render(ConfirmPage, { props: { dialog: { confirmPhrase: "Acme" } } });
    expect(attribute(tag(body, 'data-test="trigger"'), "aria-haspopup")).toBe("dialog");
    expect(body).not.toContain('data-ui="confirm-dialog');
    expect(body).not.toContain("Delete supplier?");
  });
});

describe("what depends on the viewport, on the server", () => {
  it("renders a sheet's trigger and no sheet", () => {
    const { body } = render(SheetPage, { props: { sheet: { keepMounted: true } } });
    expect(attribute(tag(body, 'data-test="trigger"'), "aria-haspopup")).toBe("dialog");
    expect(body).not.toContain('data-ui="sheet');
  });

  it("knows neither a compact viewport nor a coarse pointer", () => {
    const { body } = render(ViewportPage, { props: {} });
    expect(body).toContain("false false");
  });
});
