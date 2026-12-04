import { type Component, createRawSnippet, type Snippet } from "svelte";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { prepareAnnouncer } from "../announcer/announcer.js";
import type { PartialUiConfig } from "../config/types.js";
import type { Density } from "../types.js";
import Stage from "./stage.fixture.svelte";

// What the browser tests of the components share: a stage to render them on, and ways to find
// what they rendered, read what they announced, and leave the page clean for the next test.

type Refs = (HTMLElement | null | undefined)[];

export interface Surroundings {
  config?: PartialUiConfig | (() => PartialUiConfig);
  density?: Density;
  /** Classes of the element around the instances. */
  class?: string;
  /** Bind every instance's `ref`; the result's `refs()` returns them. */
  bindRefs?: boolean;
}

interface StageProps extends Surroundings {
  component: unknown;
  instances: unknown[];
}

// The stage is generic over the props of what it renders, which a component type cannot say.
const StageOf = Stage as unknown as Component<StageProps, { boundRefs: () => Refs }>;

type Staged = Awaited<ReturnType<typeof render<typeof StageOf>>> & {
  /** What each instance bound as `ref`, when `bindRefs` was asked for. */
  refs: () => Refs;
};

/** A snippet of plain text, for `children` and the other content props. */
export function text(content: string): Snippet {
  return createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));
}

/** A snippet of markup with one root element. */
export function markup(html: string): Snippet {
  return createRawSnippet(() => ({ render: () => html }));
}

/** Keeps an expected warning out of the test output: `vi.spyOn(console, "warn").mockImplementation(silence)`. */
export function silence(): void {
  // Nothing to do.
}

/** Renders `component` once per entry of `instances`, in a real page with the library's styles. */
export async function stage<Props extends object>(
  component: Component<Props>,
  instances: Props[],
  surroundings: Surroundings = {},
): Promise<Staged> {
  const screen = await render(StageOf, { component, instances, ...surroundings });
  return Object.assign(screen, { refs: () => screen.component.boundRefs() });
}

/** The first element with this `data-ui` name. Throws when there is none. */
export function part(root: ParentNode, name: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`no element with data-ui="${name}"`);
  return found;
}

/** Every element with this `data-ui` name. */
export function parts(root: ParentNode, name: string): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[data-ui="${name}"]`)];
}

/** The element with this id, wherever it is in the page. */
export function byId(id: string | null | undefined): HTMLElement | null {
  if (id === null || id === undefined) return null;
  return document.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
}

/** What names an element: the text of the one its `aria-labelledby` points at. */
export function nameOf(element: Element | null): string | undefined {
  return byId(element?.getAttribute("aria-labelledby"))?.textContent.trim();
}

/** The number in a computed length: `px(style.paddingTop)`. */
export function px(length: string): number {
  return Number(length.replace("px", ""));
}

/**
 * Takes the motion out of everything inside `root`, by its tokens. For a test of something
 * that opens and closes, where the transition is not what is tested: a press waits for what
 * it is aimed at to stand still.
 */
export function still(root: HTMLElement): void {
  for (const speed of ["fast", "normal", "slow"]) {
    root.style.setProperty(`--ui-duration-${speed}`, "0s");
  }
}

export function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/**
 * Waits until the live regions take a message at once. A message sent sooner is held back until
 * they have settled, and would land in a later test than the one that caused it. For the
 * `beforeAll` of a file that reads `announced()`.
 */
export async function announcerReady(): Promise<void> {
  prepareAnnouncer();
  await wait(200);
}

/** What the announcer has been given and not yet cleared, for one politeness. */
export function announced(politeness: "polite" | "assertive" = "polite"): string[] {
  const region = document.querySelector(`[data-ui="announcer.${politeness}"]`);
  return [...(region?.children ?? [])].map((entry) => entry.textContent);
}

/** Empties the live regions, so a test sees only its own announcements. */
export function clearAnnouncements(): void {
  for (const region of document.querySelectorAll('[data-ui^="announcer."]')) {
    region.replaceChildren();
  }
}

/**
 * Moves the pointer off everything a test renders. The pointer stays where the last test left it,
 * and whatever the next test renders there would be hovered. For the `afterEach` of a file that
 * clicks or hovers with `userEvent`.
 */
export async function pointerAway(): Promise<void> {
  const corner = document.createElement("div");
  // An id, so that the locator made for it cannot match anything a test left in the page.
  corner.id = "pointer-away";
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}
