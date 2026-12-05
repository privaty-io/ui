import { createRawSnippet, type Component, type Snippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Alert from "./alert/alert.svelte";
import Badge from "./badge/badge.svelte";
import Button from "./button/button.svelte";
import Canvas from "./canvas/canvas.svelte";
import Divider from "./divider/divider.svelte";
import EmptyState from "./empty-state/empty-state.svelte";
import Kbd from "./kbd/kbd.svelte";
import Link from "./link/link.svelte";
import Progress from "./progress/progress.svelte";
import ScrollArea from "./scroll-area/scroll-area.svelte";
import Skeleton from "./skeleton/skeleton.svelte";
import SkipLink from "./skip-link/skip-link.svelte";
import Spinner from "./spinner/spinner.svelte";
import Tag from "./tag/tag.svelte";
import Stage from "./testing/stage.fixture.svelte";
import ThemeToggle from "./theming/theme-toggle.svelte";
import Tiles from "./tile/tile.fixture.svelte";
import ToggleButton from "./toggle-button/toggle-button.svelte";

// What a server sends for the components whose first render matters: the page has to work, and
// be named, before any script has run.

function text(content: string): Snippet {
  return createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));
}

// The class names hold the names of the attributes they react to, so they are left out of what
// the tests search.
function attributes(html: string): string {
  return html.replaceAll(/ class="[^"]*"/gu, "");
}

/** The opening tag that holds `marker`, without its classes. */
function tag(html: string, marker: string): string {
  const start = html.lastIndexOf("<", html.indexOf(marker));
  return attributes(html.slice(start, html.indexOf(">", start) + 1));
}

describe("buttons and links on the server", () => {
  it("renders a button that does not submit and is not busy", () => {
    const { body } = render(Button, { props: { children: text("Save") } });
    const button = tag(body, 'data-ui="button"');
    expect(button).toContain('type="button"');
    expect(button).not.toContain("data-loading");
    expect(button).not.toContain("aria-busy");
    expect(body).toContain("Save");
  });

  it("renders a skip link that works as a plain fragment link", () => {
    const { body } = render(SkipLink);
    expect(tag(body, 'data-ui="skip-link"')).toContain('href="#main"');
    expect(body).toContain("Skip to main content");
  });

  it("renders every icon and label of a theme toggle, and marks none as current", () => {
    const { body } = render(ThemeToggle);
    const toggle = tag(body, 'data-ui="theme-toggle"');
    const describedBy = /aria-describedby="([^"]+)"/u.exec(toggle)?.[1];
    expect(body.match(/data-ui="theme-toggle.icon"/gu)).toHaveLength(3);
    expect(body.match(/data-ui="theme-toggle.label"/gu)).toHaveLength(3);
    expect(attributes(body)).not.toContain("data-current");
    expect(describedBy).toBeDefined();
    expect(body).toContain(`id="${describedBy}"`);
    for (const label of ["System", "Light", "Dark"]) expect(body).toContain(`>${label}<`);
  });
});

describe("config on the server", () => {
  it("gives a component its default props and its words", () => {
    const { body } = render(Stage, {
      props: {
        component: SkipLink,
        instances: [{}],
        config: {
          defaults: { SkipLink: { href: "#indhold" } },
          labels: { skipLink: { label: "Gå til indhold" } },
        },
      },
    });
    expect(tag(body, 'data-ui="skip-link"')).toContain('href="#indhold"');
    expect(body).toContain("Gå til indhold");
  });
});

describe("surfaces on the server", () => {
  it("names a tile by its title from the first byte", () => {
    const { body } = render(Tiles);
    const titled = tag(body, 'data-test="titled"');
    const labelledBy = /aria-labelledby="([^"]+)"/u.exec(titled)?.[1];
    expect(labelledBy).toBeDefined();
    expect(body).toContain(`id="${labelledBy}"`);
    expect(tag(body, 'data-test="inset"')).toContain('role="group"');
  });

  it("leaves a tile with a header written by hand to be named once it hydrates", () => {
    const { body } = render(Tiles);
    expect(tag(body, 'data-test="by-hand"')).not.toContain("aria-labelledby");
    expect(tag(body, 'data-test="plain"')).not.toContain("aria-labelledby");
  });

  it("renders a scroll area as a plain scrolling element", () => {
    const { body } = render(ScrollArea, {
      props: { children: text("Rows"), "aria-label": "Events", shadows: true },
    });
    const area = tag(body, 'data-ui="scroll-area"');
    expect(area).toContain('role="group"');
    expect(area).toContain("data-shadows");
    expect(area).not.toContain("tabindex");
    expect(area).not.toContain("data-overflow");
  });
});

describe("feedback on the server", () => {
  it("renders an open alert, and nothing for a closed one", () => {
    const open = render(Alert, { props: { title: "Heads up", tone: "critical" } }).body;
    expect(tag(open, 'data-ui="alert"')).toContain('data-state="open"');
    expect(open).toContain("Heads up");
    const closed = render(Alert, { props: { title: "Heads up", open: false } }).body;
    expect(closed).not.toContain("data-ui");
  });

  it("renders a spinner with its label, and a skeleton hidden from assistive technology", () => {
    expect(render(Spinner).body).toContain(">Loading<");
    const { body } = render(Skeleton, { props: { variant: "text", lines: 3 } });
    expect(tag(body, 'data-ui="skeleton"')).toContain('aria-hidden="true"');
    expect(body.match(/data-ui="skeleton.line"/gu)).toHaveLength(3);
  });

  it("renders a progress bar with its values and its fill", () => {
    const { body } = render(Progress, {
      props: { label: "Importing", value: 40, showValue: true },
    });
    const track = tag(body, 'data-ui="progress.track"');
    expect(track).toContain('role="progressbar"');
    expect(track).toContain('aria-valuenow="40"');
    expect(track).toContain('aria-valuetext="40%"');
    expect(track).toContain("--ui-progress-fraction: 0.4");
    expect(body).toContain(">40%<");
  });
});

// The components that are markup and nothing else: a server writes all there is of them.
type Loose = Component<Record<string, unknown>>;
const plain = (
  [
    ["link", Link, { href: "/orders", children: text("Orders") }, "Orders"],
    ["toggle-button", ToggleButton, { children: text("Bold") }, "Bold"],
    ["badge", Badge, { children: text("New") }, "New"],
    ["tag", Tag, { children: text("Draft") }, "Draft"],
    ["kbd", Kbd, { children: text("K") }, "K"],
    ["empty-state", EmptyState, { title: "Nothing yet" }, "Nothing yet"],
    ["canvas", Canvas, { children: text("Tiles") }, "Tiles"],
    ["divider", Divider, {}, ""],
  ] as [string, unknown, Record<string, unknown>, string][]
).map(([name, component, given, shown]) => [name, component as Loose, given, shown] as const);

describe("the plain components on the server", () => {
  it.for(plain)("renders a %s", ([name, component, given, shown]) => {
    const { body } = render(component, { props: given });
    expect(body).toContain(`data-ui="${name}"`);
    expect(body).toContain(shown);
  });

  it("writes a link as an anchor, and a toggle button as one that is not pressed", () => {
    const link = render(Link as unknown as Loose, { props: { href: "/orders" } }).body;
    expect(tag(link, 'data-ui="link"')).toContain('href="/orders"');
    const toggle = render(ToggleButton as unknown as Loose, { props: { children: text("Bold") } });
    expect(tag(toggle.body, 'data-ui="toggle-button"')).toContain('aria-pressed="false"');
  });
});
