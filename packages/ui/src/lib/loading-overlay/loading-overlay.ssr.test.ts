import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag } from "../testing/html.fixture.js";
import Page from "./loading-overlay.fixture.svelte";

describe("LoadingOverlay on the server", () => {
  it("renders a region that loads out of reach, with its veil and nothing to wait out", () => {
    const { body } = render(Page, { props: { initial: true } });
    const root = tag(body, 'data-ui="loading-overlay"');
    expect(attribute(root, "role")).toBe("group");
    expect(root).toContain("data-loading");
    expect(root).toContain("data-veiled");
    const content = tag(body, 'data-ui="loading-overlay.content"');
    expect(content).toContain("inert");
    expect(attribute(content, "aria-busy")).toBe("true");
    const veil = tag(body, 'data-ui="loading-overlay.veil"');
    expect(attribute(veil, "data-state")).toBe("open");
    expect(veil).not.toContain("data-late");
    expect(body).toContain('data-ui="loading-overlay.status"');
    expect(body).toContain('aria-hidden="true"');
  });

  it("renders a region that does not load as its content and no more", () => {
    const { body } = render(Page, { props: {} });
    const content = tag(body, 'data-ui="loading-overlay.content"');
    expect(content).not.toContain("inert");
    expect(content).not.toContain("aria-busy");
    expect(body).not.toContain("loading-overlay.veil");
    expect(body).not.toContain("loading-overlay.status");
    expect(tag(body, 'data-ui="loading-overlay"')).not.toContain("data-loading");
  });
});
