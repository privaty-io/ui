import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag } from "../testing/html.fixture.js";
import Page from "./truncate.fixture.svelte";

describe("Truncate on the server", () => {
  it("renders the text clipped by its styles, with nothing that is only known in a browser", () => {
    const { body } = render(Page, { props: {} });
    const root = tag(body, 'data-ui="truncate"');
    expect(body).toContain("text-ellipsis");
    expect(root).not.toContain("data-clipped");
    expect(root).not.toContain("tabindex");
    expect(root).not.toContain("data-lines");
    expect(body).toContain("Nordic Paper and Packaging Supplies of Greater Copenhagen");
    expect(body).not.toContain('data-ui="tooltip"');
  });

  it("renders the limit of a text of several lines", () => {
    const { body } = render(Page, { props: { truncate: { lines: 3 } } });
    const root = tag(body, 'data-ui="truncate"');
    expect(attribute(root, "data-lines")).toBe("3");
    expect(attribute(root, "style")).toContain("-webkit-line-clamp: 3");
  });
});
