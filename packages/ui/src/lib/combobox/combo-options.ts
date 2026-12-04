import type { OptionFilter } from "../collection/filter.js";
import type { Collection, CollectionItem } from "../collection/options.js";
import type { OptionItem, OptionValue } from "../collection/types.js";
import type { CloseReason } from "../layers/types.js";
import type { Presentation } from "../types.js";
import type { ComboboxQueryReason } from "./types.js";

// A component's `onopenchange` names the reasons that occur for it. Declared this way, it fits
// here as it is, and can be called with any of them.
type OpenChange = {
  handler(open: boolean, detail: { reason: CloseReason }): void;
}["handler"];

/** What a `Combo` is created from: the props of the component, as functions. */
export interface ComboOptions<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The instance's generated id, and the id of the field. */
  uid: string;
  id: () => string;
  collection: () => Collection<V, O>;
  /** Whether it takes input: not while it is read-only or disabled. */
  usable: () => boolean;
  value: () => V | null;
  /** Writes the bindable `value` and nothing else: for a reset. */
  set: (value: V | null) => void;
  /** Writes it, and reports it where it differs: the user settled on it. */
  commit: (value: V | null, item: CollectionItem<V, O> | null) => void;
  /** What a form reset returns to. */
  resetTarget: () => V | null;
  query: () => string;
  /** Writes the bindable `query`. */
  writeQuery: (query: string) => void;
  onquerychange: () =>
    | ((query: string, detail: { reason: ComboboxQueryReason }) => void)
    | undefined;
  freeText: () => boolean;
  clearable: () => boolean;
  filter: () => OptionFilter<O> | undefined;
  /** Options are on their way: nothing is said about how many match. */
  loading: () => boolean;
  /** The announcement of how many options are left for what was typed. */
  matches: () => (count: number) => string;
  /** The announcement that text was not kept, with what the field shows again. */
  restored: () => (text: string) => string;
  /** The field of the box, and the root of the control. */
  input: () => HTMLInputElement | null;
  root: () => HTMLElement | null;
  presentation: () => Presentation | undefined;
  open: () => boolean;
  /** Writes the bindable `open`. A function binding may refuse. */
  write: (open: boolean) => void;
  onopenchange: () => OpenChange | undefined;
  closeOnEscape: () => boolean | undefined;
  closeOnOutsidePress: () => boolean | undefined;
  closeOnFocusOut: () => boolean | undefined;
  keepMounted: () => boolean | undefined;
}
