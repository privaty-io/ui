import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IconSource } from "../types.js";

/** The variants of an alert. Extended by declaration merging, as `ButtonVariants` is. */
export interface AlertVariants {
  soft: true;
  outline: true;
}
export type AlertVariant = keyof AlertVariants;

/**
 * The tones of an alert. A project tone is one entry under `recipes.alert.tones` that assigns
 * the `--ui-alert-*` colors, and its name here.
 */
export interface AlertTones {
  neutral: true;
  accent: true;
  info: true;
  positive: true;
  warning: true;
  critical: true;
}
export type AlertTone = keyof AlertTones;

export type AlertCloseReason = "close-button";

export interface AlertChangeDetail {
  reason: AlertCloseReason;
}

export interface AlertClasses {
  icon?: ClassValue | null;
  content?: ClassValue | null;
  title?: ClassValue | null;
  body?: ClassValue | null;
  actions?: ClassValue | null;
  close?: ClassValue | null;
}

/** At least one of `title` and `children` is needed. An alert never dismisses itself. */
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "title"> {
  /** What kind of message it is: color, default icon and how it is announced. Default `info`. */
  tone?: AlertTone;
  /** Default `soft`. */
  variant?: AlertVariant;
  /** A short heading line. It is not a heading element. */
  title?: string | Snippet;
  /** The message. */
  children?: Snippet;
  /** Replaces the tone's icon. `null` shows none. */
  icon?: IconSource | null;
  /** Shows a close button. */
  dismissible?: boolean;
  /**
   * How an alert that appears after the page has loaded is announced. Default: `assertive` for
   * the critical tone and `polite` for the others. `off` never announces it.
   */
  politeness?: "polite" | "assertive" | "off";
  /** Whether the alert is shown. Bindable; `undefined` is read as `true`. */
  open?: boolean;
  /** Fires when the user dismisses it. */
  onopenchange?: (open: boolean, detail: AlertChangeDetail) => void;
  /** Buttons or links that act on the message. */
  actions?: Snippet;
  class?: ClassValue | null;
  classes?: AlertClasses;
  ref?: HTMLDivElement | null;
}
