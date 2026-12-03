import { defineRecipe } from "../../recipes/recipe.js";
import { sizeScope } from "./foundations.js";

// Everything that is pressed: buttons, links, and what is built from them.

/** Also the skin of `IconButton`, `Link` and `ToggleButton`, so it has to work on an anchor. */
export const buttonRecipe = defineRecipe("button", {
  base: [
    "group/button inline-flex h-ui-control shrink-0 items-center justify-center gap-(--ui-button-gap,var(--ui-control-gap)) px-ui-control",
    "rounded-(--ui-button-radius,var(--ui-radius-control)) border-ui border-transparent",
    "text-ui-control font-(--ui-button-font-weight,var(--ui-font-weight-medium)) whitespace-nowrap",
    "disabled:opacity-50 aria-disabled:not-data-loading:opacity-50",
  ],
  sizes: sizeScope,
  variants: {
    primary: [
      "bg-ui-accent text-ui-on-accent",
      "not-disabled:not-aria-disabled:hover:bg-ui-accent-hover not-disabled:not-aria-disabled:active:bg-ui-accent-active",
    ],
    secondary: [
      "border-ui-line-control",
      "not-disabled:not-aria-disabled:hover:border-ui-line-control-hover not-disabled:not-aria-disabled:hover:bg-ui-hover",
      "not-disabled:not-aria-disabled:active:bg-ui-active",
    ],
    ghost:
      "not-disabled:not-aria-disabled:hover:bg-ui-hover not-disabled:not-aria-disabled:active:bg-ui-active",
    // Inline: it takes its size from the text around it and wraps with it.
    text: [
      "inline h-auto px-0.5 text-[length:inherit] font-[inherit] whitespace-normal [--ui-control-icon:1em] after:hidden",
      "underline decoration-ui-line-control underline-offset-3",
      "not-disabled:not-aria-disabled:hover:bg-ui-hover not-disabled:not-aria-disabled:hover:decoration-current",
    ],
  },
  tones: {
    // The variants hold the neutral tone.
    neutral: {},
    critical: {
      primary: [
        "bg-ui-critical text-ui-on-critical",
        "not-disabled:not-aria-disabled:hover:bg-ui-critical-hover not-disabled:not-aria-disabled:active:bg-ui-critical-active",
      ],
      secondary: [
        "border-ui-critical-line text-ui-on-critical-soft",
        "not-disabled:not-aria-disabled:hover:border-ui-critical-line not-disabled:not-aria-disabled:hover:bg-ui-critical-soft",
        "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--ui-critical-soft),var(--ui-critical)_15%)]",
      ],
      ghost: [
        "text-ui-on-critical-soft not-disabled:not-aria-disabled:hover:bg-ui-critical-soft",
        "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--ui-critical-soft),var(--ui-critical)_15%)]",
      ],
      text: "text-ui-on-critical-soft decoration-ui-critical-line not-disabled:not-aria-disabled:hover:bg-ui-critical-soft",
    },
  },
  parts: {
    // The inline text variant has no gap to set its icons off with.
    icon: "inline-flex shrink-0 align-[-0.125em] in-data-[variant=text]:mr-[0.25em]",
    // A spinner that lies over the label hides it from the eye and leaves it as the name.
    // It may be narrower than its text, so that a label that clips itself (a Truncate) can.
    label: "min-w-0 group-has-data-centered/button:opacity-0",
    trailingIcon: "inline-flex shrink-0 align-[-0.125em] in-data-[variant=text]:ml-[0.25em]",
    spinner:
      "inline-flex shrink-0 items-center justify-center data-centered:absolute data-centered:inset-0",
  },
});

/** What an icon button adds to the button recipe. Its sizes are the button's. */
export const iconButtonRecipe = defineRecipe("iconButton", {
  base: "aspect-square px-0",
});

/** What a link adds to the button recipe. */
export const linkRecipe = defineRecipe("link", {
  base: "data-icon-only:aspect-square data-icon-only:px-0",
  variants: {
    ghost: "not-aria-[current=false]:aria-[current]:bg-ui-selected",
    text: "not-aria-[current=false]:aria-[current]:no-underline",
  },
  parts: {
    externalHint: "sr-only",
  },
});

/** What a toggle button adds to the button recipe: the pressed state of each variant. */
export const toggleButtonRecipe = defineRecipe("toggleButton", {
  base: [
    "data-icon-only:aspect-square data-icon-only:px-0",
    "forced-colors:aria-pressed:border-[Highlight] forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]",
  ],
  variants: {
    primary:
      "aria-pressed:bg-ui-accent-active aria-pressed:inset-ring-2 aria-pressed:inset-ring-ui-on-accent",
    secondary: [
      "aria-pressed:border-ui-text aria-pressed:bg-ui-selected",
      "aria-pressed:not-disabled:not-aria-disabled:hover:bg-ui-active",
    ],
    ghost: [
      "aria-pressed:border-ui-line-control aria-pressed:bg-ui-selected",
      "aria-pressed:not-disabled:not-aria-disabled:hover:bg-ui-active",
    ],
  },
  tones: {
    neutral: {},
    critical: {
      primary:
        "aria-pressed:bg-ui-critical-active aria-pressed:inset-ring-2 aria-pressed:inset-ring-ui-on-critical",
      secondary: [
        "aria-pressed:border-ui-on-critical-soft aria-pressed:bg-ui-critical-soft",
        "aria-pressed:not-disabled:not-aria-disabled:hover:bg-ui-critical-soft",
      ],
      ghost: [
        "aria-pressed:border-ui-critical-line aria-pressed:bg-ui-critical-soft",
        "aria-pressed:not-disabled:not-aria-disabled:hover:bg-ui-critical-soft",
      ],
    },
  },
});

/**
 * The icon of a theme toggle follows `data-theme-preference` on the root element, so the server
 * renders the same markup whatever the preference is. A project theme adds its own selector to
 * `parts.icon` and `parts.label`; until it does, script marks the current one after hydration.
 */
export const themeToggleRecipe = defineRecipe("themeToggle", {
  parts: {
    icon: [
      "hidden data-current:inline-flex",
      "[[data-theme-preference=system]_&]:data-[preference=system]:inline-flex",
      "[[data-theme-preference=light]_&]:data-[preference=light]:inline-flex",
      "[[data-theme-preference=dark]_&]:data-[preference=dark]:inline-flex",
    ],
    description: "sr-only",
    label: [
      "hidden data-current:inline",
      "[[data-theme-preference=system]_&]:data-[preference=system]:inline",
      "[[data-theme-preference=light]_&]:data-[preference=light]:inline",
      "[[data-theme-preference=dark]_&]:data-[preference=dark]:inline",
    ],
  },
});

export const skipLinkRecipe = defineRecipe("skipLink", {
  // Overlays are in the top layer, above every z-index, so this one number is the library's whole
  // stacking order: the link has to clear whatever a page stacks, a sticky header included.
  base: [
    "fixed top-(--ui-skip-link-offset,var(--ui-gutter)) left-(--ui-skip-link-offset,var(--ui-gutter)) z-[2147483647]",
    "inline-flex h-ui-control items-center rounded-(--ui-button-radius,var(--ui-radius-control)) bg-ui-accent px-ui-control",
    "text-ui-control font-ui-medium whitespace-nowrap text-ui-on-accent not-focus:sr-only",
  ],
});
