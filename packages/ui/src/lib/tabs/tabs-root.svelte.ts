import { DEV } from "esm-env";
import { getContext, setContext } from "svelte";
import { isDisabledItem, rovingIndex } from "../collection/roving.js";
import type { Key, Orientation } from "../types.js";
import { createRoster, keyOf, type Roster, type TabEntry } from "./roster.svelte.js";
import type { TabsActivation } from "./types.js";

// What a `Tabs` and its tabs share. A `Tab` is a button in the list and a panel after it, and
// a server has to write both in one render with the right one selected. So `Tabs` renders its
// children three times: once to learn which tabs there are, once for the buttons, once for
// the panels. Each `Tab` is told by context which of the three it is in.

export type PassKind = "collect" | "tab" | "panel";

/** One run through the children. */
export interface TabsPass {
  kind: PassKind;
  root: TabsRoot;
  roster: Roster;
}

export interface TabsOptions {
  id: () => string;
  value: () => Key | null | undefined;
  /** Writes the bindable `value`. */
  write: (value: Key) => void;
  onvaluechange: () => ((value: Key, detail: Record<string, never>) => void) | undefined;
  orientation: () => Orientation;
  activation: () => TabsActivation;
  keepMounted: () => boolean;
}

const passKey = Symbol("tabs pass");

/** For `TabsPass`: every `Tab` rendered inside it belongs to this run. */
export function setPass(pass: TabsPass): void {
  setContext(passKey, pass);
}

/** The run a `Tab` is rendered in. Outside a `Tabs` there is none: it renders nothing. */
export function usePass(): TabsPass | undefined {
  const pass = getContext<TabsPass | undefined>(passKey);
  if (!pass && DEV) console.warn("[@privaty/ui] Tab: used outside a Tabs. It renders nothing.");
  return pass;
}

export class TabsRoot {
  readonly #options: TabsOptions;
  readonly passes: Record<PassKind, TabsPass>;
  /** The id of the tab focus is on, while it is in the list: the one `Tab` then leaves from. */
  active = $state<string | null>(null);
  list = $state<HTMLElement | null>(null);

  constructor(options: TabsOptions) {
    this.#options = options;
    const pass = (kind: PassKind): TabsPass => ({ kind, root: this, roster: createRoster() });
    this.passes = { collect: pass("collect"), tab: pass("tab"), panel: pass("panel") };
  }

  get keepMounted(): boolean {
    return this.#options.keepMounted();
  }

  /** The tabs there are, each value once. */
  get #entries(): TabEntry[] {
    const { roster } = this.passes.collect;
    return roster.entries.filter((entry) => roster.leads(entry));
  }

  /**
   * The value of the tab that shows as selected: the one `value` names, or the first that is
   * enabled when it names none that is. A getter and no `$derived`: a server works a derived
   * out once, and this is first asked for after the tabs have been collected only by luck.
   */
  get shown(): Key | undefined {
    const entries = this.#entries;
    const value = this.#options.value();
    const named = entries.find((entry) => entry.value === value && !entry.disabled);
    return (named ?? entries.find((entry) => !entry.disabled))?.value;
  }

  tabId(value: Key): string {
    return `${this.#options.id()}-tab-${encodeURIComponent(keyOf(value))}`;
  }

  panelId(value: Key): string {
    return `${this.#options.id()}-panel-${encodeURIComponent(keyOf(value))}`;
  }

  isSelected(value: Key): boolean {
    const { shown } = this;
    return shown !== undefined && keyOf(shown) === keyOf(value);
  }

  /** One tab stop: the tab focus is on, else the selected one. */
  isTabStop(value: Key): boolean {
    return this.active === null ? this.isSelected(value) : this.active === this.tabId(value);
  }

  /** The buttons of this list, and of no list inside a panel, as they stand in the page. */
  tabs(): HTMLElement[] {
    return [...(this.list?.querySelectorAll<HTMLElement>(":scope > [role='tab']") ?? [])];
  }

  /** The button of the tab that shows as selected. */
  selectedTab(): HTMLElement | undefined {
    const { shown } = this;
    const id = shown === undefined ? undefined : this.tabId(shown);
    return this.tabs().find((tab) => tab.id === id);
  }

  /** Tabs that came later stand where they were written. The order they are known in follows. */
  arrange(): void {
    const ids = this.tabs().map((tab) => tab.id);
    if (ids.length === 0) return;
    this.passes.collect.roster.arrange((entry) => {
      const at = ids.indexOf(this.tabId(entry.value));
      return at === -1 ? ids.length : at;
    });
  }

  #valueOf(tab: Element): Key | undefined {
    return this.#entries.find((entry) => this.tabId(entry.value) === tab.id)?.value;
  }

  /** The user picked a tab. */
  select(tab: Element): void {
    const value = this.#valueOf(tab);
    if (value === undefined || isDisabledItem(tab) || this.isSelected(value)) return;
    this.#options.write(value);
    this.#options.onvaluechange()?.(value, {});
  }

  /** An arrow, `Home` or `End` on a tab. Only the arrows of the list's own axis move. */
  onkeydown = (event: KeyboardEvent): void => {
    const tabs = this.tabs();
    const from = tabs.findIndex((tab) => tab === event.target);
    const { list } = this;
    if (from === -1 || !list) return;
    const items = tabs.map((tab) => ({ disabled: isDisabledItem(tab) }));
    const rtl = getComputedStyle(list).direction === "rtl";
    const orientation = this.#options.orientation();
    const to = rovingIndex(event, items, from, { orientation, wrap: true, rtl });
    if (to === undefined) return;
    event.preventDefault();
    const tab = tabs.at(to);
    if (!tab || to === from) return;
    tab.focus();
    if (this.#options.activation() === "automatic") this.select(tab);
  };
}
