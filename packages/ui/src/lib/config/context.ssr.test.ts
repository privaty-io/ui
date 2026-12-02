import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Provider from "./config-provider.fixture.svelte";
import Reader from "./config-reader.fixture.svelte";

describe("config on the server", () => {
  it("renders with the config of its own request", () => {
    const danish = render(Provider, {
      props: { config: { locale: "da-DK", labels: { sheet: { close: "Luk" } } } },
    });
    expect(danish.body).toContain("Luk|Switch theme|da-DK|required");
  });

  it("does not carry one request's config into the next", () => {
    render(Provider, {
      props: { config: { locale: "da-DK", labels: { sheet: { close: "Luk" } } } },
    });
    const next = render(Reader);
    expect(next.body).toContain("Close|Switch theme|no locale|required");
  });

  it("renders the same text as the browser for a nested config", () => {
    const { body } = render(Provider, {
      props: { config: { locale: "da-DK" }, inner: { field: { marker: "optional" } } },
    });
    expect(body).toContain("Close|Switch theme|da-DK|optional");
    expect(body).toContain("Close|Switch theme|da-DK|required");
  });
});
