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
import type { UiConfig } from "./types.js";

/** The built-in defaults: what every component uses when no config is set. */
export const defaultUiConfig: UiConfig = {
  field: {
    labelPlacement: "top",
    marker: "required",
  },
  labels: {
    alert: {
      close: "Dismiss",
    },
    button: {
      loading: "Loading",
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
    passwordInput: {
      reveal: "Show password",
    },
    searchInput: {
      clear: "Clear search",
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
    textarea: {
      counter: (count, limit) => (limit === undefined ? `${count}` : `${count} / ${limit}`),
      limitReached: "Character limit reached",
    },
    textInput: {
      clear: "Clear",
      counter: (count, limit) => (limit === undefined ? `${count}` : `${count} / ${limit}`),
      limitReached: "Character limit reached",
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
