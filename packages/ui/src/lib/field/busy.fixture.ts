// What the page of busy controls is given, and what its test reads back.

export interface BusyPage {
  /** What the controls are locked with. Default: `"busy"`. */
  lock?: boolean | "busy";
}

/** What each control of the page holds, by the name of the control. */
export type Held = Record<string, unknown>;
