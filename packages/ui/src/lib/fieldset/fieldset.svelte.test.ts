import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { part, parts, pointerAway, silence, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Group from "./fieldset.fixture.svelte";
import Fieldset from "./fieldset.svelte";

type GroupProps = Parameters<typeof render<typeof Group>>[1];

async function group(props: GroupProps = {}) {
  const screen = await render(Group, props);
  const { container } = screen;
  const [outer, inner] = parts(container, "fieldset") as HTMLFieldSetElement[];
  const [first, second] = parts(container, "text-input");
  return {
    screen,
    outer,
    inner,
    first,
    second,
    custom: part(container, "field"),
    context: () =>
      JSON.parse(container.querySelector('[data-test="context"]')?.textContent ?? "{}") as object,
    element: (name: string) =>
      container.querySelector(`[data-test="${name}"]`) as HTMLInputElement | HTMLButtonElement,
  };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Fieldset", () => {
  it("is a native fieldset named by its legend and described by its description", async () => {
    const screen = await stage(Fieldset, [
      { label: "Billing address", description: "As on your card", children: text("fields") },
    ]);
    const root = part(screen.container, "fieldset");
    const description = part(root, "fieldset.description");
    expect(root.tagName).toBe("FIELDSET");
    expect(part(root, "fieldset.legend").tagName).toBe("LEGEND");
    expect(root.firstElementChild).toBe(part(root, "fieldset.legend"));
    expect(root.getAttribute("aria-describedby")).toBe(description.id);
    expect(part(root, "fieldset.content").textContent).toBe("fields");
    await expect
      .element(screen.getByRole("group", { name: "Billing address" }))
      .toHaveAccessibleDescription("As on your card");
  });

  it("renders no legend when aria-label names it, and warns when nothing does", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const screen = await stage(Fieldset, [{ "aria-label": "Filters", children: text("fields") }]);
    expect(screen.container.querySelector("legend")).toBeNull();
    await expect.element(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
    await stage(Fieldset, [{ children: text("fields") }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Fieldset: no name"));
  });
});

describe("Fieldset look and classes", () => {
  it("has none of a fieldset's own border, padding or minimum width", async () => {
    const screen = await stage(
      Fieldset,
      [{ label: "A group", children: text("a-very-long-word-that-would-hold-it-open") }],
      { class: "grid w-20" },
    );
    const root = part(screen.container, "fieldset");
    const style = getComputedStyle(root);
    expect(style.borderTopWidth).toBe("0px");
    expect(style.paddingLeft).toBe("0px");
    expect(getComputedStyle(part(root, "fieldset.legend")).paddingLeft).toBe("0px");
    expect(root.getBoundingClientRect().width).toBe(80);
  });

  it("gives the root its class, its parts their classes, and binds the fieldset as ref", async () => {
    const screen = await stage(
      Fieldset,
      [{ label: "A group", class: "w-40", classes: { content: "flex" }, children: text("x") }],
      { bindRefs: true },
    );
    const root = part(screen.container, "fieldset");
    expect(root.classList.contains("w-40")).toBe(true);
    expect(part(root, "fieldset.content").classList.contains("flex")).toBe(true);
    expect(screen.refs()[0]).toBe(root);
  });
});

describe("Fieldset disabled", () => {
  it("disables every control inside, and an inner control cannot undo it", async () => {
    const { outer, first, custom, element } = await group({
      outer: { disabled: true },
      first: { disabled: false },
    });
    expect(outer.disabled).toBe(true);
    expect(outer.dataset.disabled).toBe("");
    expect(first.dataset.disabled).toBe("");
    expect(part(first, "text-input.input").matches(":disabled")).toBe(true);
    expect(custom.dataset.disabled).toBe("");
    for (const name of ["custom", "native", "button"]) {
      expect(element(name).matches(":disabled")).toBe(true);
    }
  });

  it("takes everything inside out of the submission", async () => {
    const onsend = vi.fn<(names: string[]) => void>();
    const { screen } = await group({ onsend, inner: { disabled: true } });
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onsend).toHaveBeenLastCalledWith(["first", "custom", "native"]);
    await screen.rerender({ onsend, outer: { disabled: true }, inner: {} });
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onsend).toHaveBeenLastCalledWith([]);
  });

  it("stays disabled in an inner fieldset that says otherwise", async () => {
    const { inner, second, context } = await group({
      outer: { disabled: true },
      inner: { disabled: false },
      second: { disabled: false },
    });
    expect(inner.hasAttribute("disabled")).toBe(false);
    expect(inner.dataset.disabled).toBe("");
    expect(second.dataset.disabled).toBe("");
    expect(context()).toMatchObject({ disabled: true });
  });
});

describe("Fieldset shared values", () => {
  it("passes readonly, size and label placement to the fields inside, at any depth", async () => {
    const { outer, first, second, custom, element } = await group({
      outer: { readonly: true, size: "sm", labelPlacement: "start" },
      inner: {},
    });
    for (const root of [first, second, custom]) {
      expect(root.dataset.readonly).toBe("");
      expect(root.dataset.size).toBe("sm");
      expect(root.dataset.labelPlacement).toBe("start");
    }
    expect(outer.dataset.readonly).toBe("");
    expect(outer.dataset.size).toBe("sm");
    expect(element("native").hasAttribute("readonly")).toBe(false);
    expect(element("button").dataset.size).toBeUndefined();
  });

  it("lets a field's own prop win, and an inner fieldset set its own", async () => {
    const { first, second, context } = await group({
      outer: { readonly: true, size: "sm", labelPlacement: "start", marker: "optional" },
      inner: { size: "lg", marker: "none" },
      first: { readonly: false, size: "md", labelPlacement: "hidden" },
    });
    expect(first.dataset.readonly).toBeUndefined();
    expect(first.dataset.size).toBe("md");
    expect(first.dataset.labelPlacement).toBe("hidden");
    expect(second.dataset.size).toBe("lg");
    expect(second.dataset.labelPlacement).toBe("start");
    expect(context()).toMatchObject({ size: "lg", labelPlacement: "start", marker: "none" });
  });

  it("sets the marker policy for the fields inside only", async () => {
    const { first, second } = await group({ inner: { marker: "optional" } });
    expect(first.querySelector('[data-ui="field.marker"]')).toBeNull();
    expect(part(second, "field.marker").textContent).toBe("(optional)");
    const { custom } = await group({ outer: { marker: "optional" } });
    expect(part(custom, "field.marker").textContent).toBe("(optional)");
  });
});

describe("Fieldset legend, updates and defaults", () => {
  it("keeps the legend on top whatever the label placement", async () => {
    const { outer, first } = await group({ outer: { labelPlacement: "start" } });
    const legend = part(outer, "fieldset.legend").getBoundingClientRect();
    expect(legend.bottom).toBeLessThanOrEqual(first.getBoundingClientRect().top);
    expect(legend.left).toBe(outer.getBoundingClientRect().left);
  });

  it("updates the fields when a prop changes, without remounting them", async () => {
    const { screen, first, element } = await group();
    const input = part(first, "text-input.input");
    await screen.rerender({ outer: { size: "lg", readonly: true, labelPlacement: "floating" } });
    expect(first.dataset.size).toBe("lg");
    expect(first.dataset.readonly).toBe("");
    expect(first.dataset.labelPlacement).toBe("floating");
    await screen.rerender({ outer: { disabled: true } });
    expect(first.dataset.size).toBeUndefined();
    expect(element("native").matches(":disabled")).toBe(true);
    expect(part(first, "text-input.input")).toBe(input);
  });

  it("takes its own defaults from config", async () => {
    const screen = await stage(Fieldset, [{ label: "A group", children: text("x") }], {
      config: { defaults: { Fieldset: { size: "sm" } } },
    });
    expect(part(screen.container, "fieldset").dataset.size).toBe("sm");
  });
});
