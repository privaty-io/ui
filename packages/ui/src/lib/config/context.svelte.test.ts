import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Provider from "./config-provider.fixture.svelte";
import Reader from "./config-reader.fixture.svelte";

function text(container: HTMLElement, name: string): string {
  return container.querySelector(`[data-test="${name}"]`)?.textContent.trim() ?? "";
}

describe("config", () => {
  it("is the defaults when nothing was set", async () => {
    const { container } = await render(Reader);
    expect(text(container, "reader")).toBe("Close|Switch theme|no locale|required");
  });

  it("reaches the subtree of the component that set it", async () => {
    const { container } = await render(Provider, {
      config: { locale: "da-DK", labels: { sheet: { close: "Luk" } } },
    });
    expect(text(container, "outer")).toBe("Luk|Switch theme|da-DK|required");
  });

  it("nests: an inner call changes a few keys and inherits the rest", async () => {
    const { container } = await render(Provider, {
      config: { locale: "da-DK", labels: { sheet: { close: "Luk" } } },
      inner: { field: { marker: "optional" }, labels: { themeToggle: { label: "Skift tema" } } },
    });
    expect(text(container, "inner")).toBe("Luk|Skift tema|da-DK|optional");
    // The inner call does not reach back out.
    expect(text(container, "outer-after")).toBe("Luk|Switch theme|da-DK|required");
  });

  it("follows the state a function config reads", async () => {
    let locale = $state("en-GB");
    let close = $state("Close it");
    const { container } = await render(Provider, {
      config: () => ({ locale, labels: { sheet: { close } } }),
      inner: { field: { marker: "none" } },
    });
    expect(text(container, "outer")).toBe("Close it|Switch theme|en-GB|required");

    locale = "da-DK";
    close = "Luk";
    flushSync();

    expect(text(container, "outer")).toBe("Luk|Switch theme|da-DK|required");
    // A nested config is merged over the outer one, so it follows too.
    expect(text(container, "inner")).toBe("Luk|Switch theme|da-DK|none");
  });
});
