import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import "../testing/tailwind.css";
import Fixture from "./visually-hidden.fixture.svelte";

describe("VisuallyHidden", () => {
  it("is part of the accessible name of what contains it", async () => {
    const screen = await render(Fixture);
    await expect
      .element(screen.getByRole("link", { name: "Report Opens in a new tab" }))
      .toBeInTheDocument();
  });

  it("takes no room and shows nothing", async () => {
    const { container } = await render(Fixture);
    const hidden = container.querySelector<HTMLElement>('[data-ui="visually-hidden"]');
    const withText = container.querySelector('[data-test="box"]')?.getBoundingClientRect().width;
    const { container: empty } = await render(Fixture, { text: "" });
    const without = empty.querySelector('[data-test="box"]')?.getBoundingClientRect().width;

    expect(hidden?.getBoundingClientRect().width).toBe(1);
    expect(hidden?.getBoundingClientRect().height).toBe(1);
    expect(hidden && getComputedStyle(hidden).position).toBe("absolute");
    expect(withText).toBe(without);
  });

  it("renders a span unless told otherwise, and takes other props and classes", async () => {
    const { container } = await render(Fixture);
    const hidden = container.querySelector('[data-ui="visually-hidden"]');
    expect(hidden?.tagName).toBe("SPAN");
    expect(hidden?.id).toBe("hint");
    expect(hidden?.classList.contains("note")).toBe(true);

    const { container: other } = await render(Fixture, { as: "strong" });
    expect(other.querySelector('[data-ui="visually-hidden"]')?.tagName).toBe("STRONG");
  });
});
