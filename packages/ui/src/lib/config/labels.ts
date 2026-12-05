// Declared as an interface so that another package of the family can add its own group of
// labels by declaration merging.

import type { DateLabels } from "./date-labels.js";

/** Every string the library renders by itself, grouped by component. */
export interface UiLabels extends DateLabels {
  alert: {
    /** The name of the button that dismisses an alert. */
    close: string;
  };
  button: {
    /** Announced after the button's name while it is busy: "Save: Loading". */
    loading: string;
  };
  combobox: {
    /** The name of the button that opens the list. */
    open: string;
    /** The name of the button that empties the field. */
    clear: string;
    /** In the list when there are no options, and when nothing matches what was typed. */
    empty: string;
    noMatches: string;
    loading: string;
    /** Announced when what was typed has narrowed the list: "12 results". */
    matches: (count: number) => string;
    /**
     * Announced when text that was typed is not kept: the field's name, and what it shows
     * again, which is nothing for a field that has no value.
     */
    restored: (label: string, value: string) => string;
  };
  confirmDialog: {
    confirm: string;
    cancel: string;
    /** The label of the field the phrase is typed into. */
    phrase: (phrase: string) => string;
  };
  dialog: {
    close: string;
  };
  drawer: {
    close: string;
  };
  field: {
    /** The marker of a required field. */
    required: string;
    /** The marker of a field that is not required. */
    optional: string;
    /** Read out where a role cannot carry the required state. */
    requiredText: string;
  };
  link: {
    /** Read after the text of a link that opens in a new tab. */
    external: string;
  };
  loadingOverlay: {
    /** Announced when the veil of a region that is being reloaded shows. */
    label: string;
  };
  numberInput: {
    /** The names of the stepper buttons. */
    increment: string;
    decrement: string;
    /** Announced when a typed number was clamped or rounded: "Changed to 10". */
    corrected: (value: string) => string;
  };
  pagination: {
    /** The name of the landmark. */
    label: string;
    previous: string;
    next: string;
    first: string;
    last: string;
    /** The name of a page's control. The number is written as the locale writes it. */
    page: (page: string) => string;
    /** "Page 3 of 12": shown in the compact form, and announced when the page changes. */
    status: (page: string, pageCount: string) => string;
    /** The label of the select of page sizes. */
    pageSize: string;
  };
  passwordInput: {
    /** The name of the button that shows and hides the text. Its pressed state says which. */
    reveal: string;
  };
  searchInput: {
    /** The name of the button that empties the search. */
    clear: string;
  };
  menu: {
    /** The name of the control in a sheet that leaves a submenu. */
    back: string;
  };
  multiSelect: {
    /** Shown in the box while nothing is chosen and it has no placeholder of its own. */
    placeholder: string;
    /** The name of the button that removes every choice, and the action of the sheet. */
    clear: string;
    /** Announced when a choice was removed from the box: "2 selected". */
    selected: (count: number) => string;
    /** In the list when there are no options, and when a search matches none. */
    empty: string;
    noMatches: string;
    /** The name of the search field in the list. */
    search: string;
    loading: string;
    /** Announced when a search has narrowed the list: "12 results". */
    matches: (count: number) => string;
    /** Read with the name of a searchable one that is read-only. */
    readonly: string;
  };
  select: {
    /** Shown in the box while nothing is chosen and the select has no placeholder of its own. */
    placeholder: string;
    /** The name of the button that empties the select. */
    clear: string;
    /** In the list when there are no options, and when a search matches none. */
    empty: string;
    noMatches: string;
    /** The name of the search field in the list. */
    search: string;
    loading: string;
    /** Announced when a search has narrowed the list: "12 results". */
    matches: (count: number) => string;
    /** The action under the list of a sheet that empties the select. */
    clearAction: string;
    /** Read with the name of a searchable select that is read-only. */
    readonly: string;
  };
  sheet: {
    close: string;
  };
  skipLink: {
    label: string;
  };
  spinner: {
    label: string;
  };
  switch: {
    /** Announced after the switch's name when a save failed and it went back: to on, to off. */
    revertedOn: string;
    revertedOff: string;
  };
  tag: {
    /** Read before the tag's text, as the name of its remove button. */
    remove: string;
  };
  tagsInput: {
    /** The name of the list of tags. */
    tags: string;
    /** The name of the button that removes every tag. */
    clear: string;
    /** Announced when a tag was added, or removed: "Ada added". */
    added: (tag: string) => string;
    removed: (tag: string) => string;
    /** Announced when a paste added several: "3 added". */
    addedCount: (count: number) => string;
    /** Announced when every tag was removed at once. */
    cleared: string;
    /** Shown and announced when a value was not added and the field has no `error`. */
    rejectedInvalid: string;
    rejectedDuplicate: string;
    rejectedLimit: (max: number) => string;
  };
  textarea: {
    /** The text of the counter: "12 / 500" with a limit, "12" without. */
    counter: (count: number, limit?: number) => string;
    /** Announced when the text reaches `maxlength`. */
    limitReached: string;
  };
  textInput: {
    /** The name of the button that empties the input. */
    clear: string;
    /** The text of the counter: "12 / 80" with a limit, "12" without. */
    counter: (count: number, limit?: number) => string;
    /** Announced when the text reaches `maxlength`. */
    limitReached: string;
  };
  toast: {
    /** The name of the region of toasts, with the key that goes to it when there is one. */
    region: (hotkey: string | null) => string;
    /** The name of the button that dismisses a toast. */
    close: string;
  };
  themeToggle: {
    label: string;
    system: string;
    light: string;
    dark: string;
  };
}
