import { afterEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { part } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import type { Size } from "../types.js";
import Container from "./context.fixture.svelte";

/** What `getFieldContext` returns beside the field, as the fixture prints it. */
function reader(page: HTMLElement): string {
  return page.querySelector('[data-test="context"]')?.textContent ?? "";
}

let size = $state<Size>("sm");

afterEach(() => {
  size = "sm";
});

describe("field context", () => {
  it("gives the fields inside what it sets, and config where it sets nothing", async () => {
    const { container: page } = await render(Container, { values: {} });
    expect(JSON.parse(reader(page))).toEqual({
      disabled: false,
      readonly: false,
      size: null,
      labelPlacement: "top",
      marker: "required",
    });
    expect(part(page, "text-input").dataset.size).toBeUndefined();
  });

  it("reaches a field with every value it sets", async () => {
    const { container: page } = await render(Container, {
      values: { size: "lg", labelPlacement: "floating", marker: "optional" },
    });
    const root = part(page, "text-input");
    expect(root.dataset.size).toBe("lg");
    expect(root.dataset.labelPlacement).toBe("floating");
    expect(part(root, "field.marker").textContent).toBe("(optional)");
    expect(JSON.parse(reader(page))).toMatchObject({ size: "lg", marker: "optional" });
  });

  it("lets a field's own props win, except over disabled", async () => {
    const { container: page } = await render(Container, {
      values: { disabled: true, readonly: true, size: "lg", labelPlacement: "floating" },
      field: { disabled: false, readonly: false, size: "sm", labelPlacement: "start" },
    });
    const root = part(page, "text-input");
    expect((part(root, "text-input.input") as HTMLInputElement).disabled).toBe(true);
    expect(root.dataset.readonly).toBeUndefined();
    expect(root.dataset.size).toBe("sm");
    expect(root.dataset.labelPlacement).toBe("start");
  });
});

describe("field context, nested and reactive", () => {
  it("nests: an inner container inherits what it does not set, and cannot enable", async () => {
    const { container: page } = await render(Container, {
      values: {
        disabled: true,
        readonly: true,
        size: "lg",
        labelPlacement: "start",
        marker: "none",
      },
      inner: { disabled: false, labelPlacement: "hidden" },
    });
    expect(JSON.parse(reader(page))).toEqual({
      disabled: true,
      readonly: true,
      size: "lg",
      labelPlacement: "hidden",
      marker: "none",
    });
    expect(part(page, "text-input").dataset.disabled).toBe("");
    expect(part(page, "text-input").dataset.readonly).toBe("");
  });

  it("follows the state a function reads", async () => {
    const { container: page } = await render(Container, { values: () => ({ size }) });
    const root = part(page, "text-input");
    const input = part(root, "text-input.input");
    expect(root.dataset.size).toBe("sm");
    size = "lg";
    await expect.poll(() => root.dataset.size).toBe("lg");
    expect(JSON.parse(reader(page))).toMatchObject({ size: "lg" });
    expect(part(root, "text-input.input")).toBe(input);
  });
});
