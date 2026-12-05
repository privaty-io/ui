import Calendar from "@lucide/svelte/icons/calendar";
import Check from "@lucide/svelte/icons/check";
import ChevronDown from "@lucide/svelte/icons/chevron-down";
import ChevronLeft from "@lucide/svelte/icons/chevron-left";
import ChevronRight from "@lucide/svelte/icons/chevron-right";
import ChevronUp from "@lucide/svelte/icons/chevron-up";
import ChevronsLeft from "@lucide/svelte/icons/chevrons-left";
import ChevronsRight from "@lucide/svelte/icons/chevrons-right";
import CircleCheck from "@lucide/svelte/icons/circle-check";
import CircleExclamationPoint from "@lucide/svelte/icons/circle-exclamation-point";
import Clock from "@lucide/svelte/icons/clock";
import Copy from "@lucide/svelte/icons/copy";
import Ellipsis from "@lucide/svelte/icons/ellipsis";
import ExternalLink from "@lucide/svelte/icons/external-link";
import Eye from "@lucide/svelte/icons/eye";
import EyeOff from "@lucide/svelte/icons/eye-off";
import Info from "@lucide/svelte/icons/info";
import LoaderCircle from "@lucide/svelte/icons/loader-circle";
import Minus from "@lucide/svelte/icons/minus";
import Monitor from "@lucide/svelte/icons/monitor";
import Moon from "@lucide/svelte/icons/moon";
import Plus from "@lucide/svelte/icons/plus";
import Search from "@lucide/svelte/icons/search";
import Sun from "@lucide/svelte/icons/sun";
import TriangleExclamationPoint from "@lucide/svelte/icons/triangle-exclamation-point";
import Upload from "@lucide/svelte/icons/upload";
import X from "@lucide/svelte/icons/x";
import { dateLabels } from "./date-labels.js";
import type { UiConfig } from "./types.js";

/** The built-in defaults: what every component uses when no config is set. */
export const defaultUiConfig: UiConfig = {
  field: {
    labelPlacement: "top",
    marker: "required",
  },
  labels: {
    ...dateLabels,
    alert: {
      close: "Dismiss",
    },
    button: {
      loading: "Loading",
    },
    combobox: {
      open: "Show suggestions",
      clear: "Clear",
      empty: "No options",
      noMatches: "No matches",
      loading: "Loading\u2026",
      matches: (count) => {
        if (count === 0) return "No matches";
        return count === 1 ? "1 result" : `${count} results`;
      },
      restored: (label, value) => {
        const said = value === "" ? "cleared" : `restored to ${value}`;
        return label === "" ? said : `${label}: ${said}`;
      },
    },
    confirmDialog: {
      confirm: "Confirm",
      cancel: "Cancel",
      phrase: (phrase) => `Type ${phrase} to confirm`,
    },
    dialog: {
      close: "Close",
    },
    drawer: {
      close: "Close",
    },
    field: {
      required: "*",
      optional: "(optional)",
      requiredText: "required",
    },
    link: {
      external: "opens in a new tab",
    },
    loadingOverlay: {
      label: "Loading",
    },
    numberInput: {
      increment: "Increase",
      decrement: "Decrease",
      corrected: (value) => `Changed to ${value}`,
    },
    pagination: {
      label: "Pagination",
      previous: "Previous page",
      next: "Next page",
      first: "First page",
      last: "Last page",
      page: (page) => `Page ${page}`,
      status: (page, pageCount) => `Page ${page} of ${pageCount}`,
      pageSize: "Rows per page",
    },
    passwordInput: {
      reveal: "Show password",
    },
    searchInput: {
      clear: "Clear search",
    },
    menu: {
      back: "Back",
    },
    multiSelect: {
      placeholder: "Select\u2026",
      clear: "Clear all",
      selected: (count) => `${count} selected`,
      empty: "No options",
      noMatches: "No matches",
      search: "Search",
      loading: "Loading\u2026",
      matches: (count) => (count === 1 ? "1 result" : `${count} results`),
      readonly: "read-only",
    },
    select: {
      placeholder: "Select\u2026",
      clear: "Clear selection",
      empty: "No options",
      noMatches: "No matches",
      search: "Search",
      loading: "Loading\u2026",
      matches: (count) => (count === 1 ? "1 result" : `${count} results`),
      clearAction: "Clear",
      readonly: "read-only",
    },
    sheet: {
      close: "Close",
    },
    skipLink: {
      label: "Skip to main content",
    },
    spinner: {
      label: "Loading",
    },
    switch: {
      revertedOn: "not saved, still on",
      revertedOff: "not saved, still off",
    },
    tag: {
      remove: "Remove",
    },
    tagsInput: {
      tags: "Entered values",
      clear: "Clear all",
      added: (tag) => `${tag} added`,
      removed: (tag) => `${tag} removed`,
      addedCount: (count) => `${count} added`,
      cleared: "All values removed",
      rejectedInvalid: "That value is not allowed",
      rejectedDuplicate: "Already added",
      rejectedLimit: (max) => (max === 1 ? "No more than 1 value" : `No more than ${max} values`),
    },
    textarea: {
      counter: (count, limit) => (limit === undefined ? `${count}` : `${count} / ${limit}`),
      limitReached: "Character limit reached",
    },
    textInput: {
      clear: "Clear",
      counter: (count, limit) => (limit === undefined ? `${count}` : `${count} / ${limit}`),
      limitReached: "Character limit reached",
    },
    toast: {
      region: (hotkey) => (hotkey === null ? "Notifications" : `Notifications (${hotkey})`),
      close: "Dismiss",
    },
    themeToggle: {
      label: "Switch theme",
      system: "System",
      light: "Light",
      dark: "Dark",
    },
  },
  icons: {
    check: Check,
    minus: Minus,
    plus: Plus,
    close: X,
    chevronDown: ChevronDown,
    chevronUp: ChevronUp,
    chevronLeft: ChevronLeft,
    chevronRight: ChevronRight,
    chevronsLeft: ChevronsLeft,
    chevronsRight: ChevronsRight,
    search: Search,
    spinner: LoaderCircle,
    calendar: Calendar,
    clock: Clock,
    eye: Eye,
    eyeOff: EyeOff,
    more: Ellipsis,
    info: Info,
    positive: CircleCheck,
    warning: TriangleExclamationPoint,
    critical: CircleExclamationPoint,
    externalLink: ExternalLink,
    upload: Upload,
    copy: Copy,
    themeSystem: Monitor,
    themeLight: Sun,
    themeDark: Moon,
  },
  defaults: {},
  recipes: {},
};
