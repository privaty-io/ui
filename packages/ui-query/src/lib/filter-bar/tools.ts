import type { LabelPlacement, Size } from "@privaty/ui";
import type { FilterBarLabels } from "../config.js";
import type { AnyQueryState } from "../state/types.js";
import type { Wording } from "./text.js";
import type { FilterBarClasses } from "./types.js";

/** What the parts of a bar are drawn with. Getters: each follows the bar's props. */
export interface BarTools {
  readonly queryState: AnyQueryState;
  readonly labels: FilterBarLabels;
  readonly wording: Wording;
  /** The fields the editor offers, in order. */
  readonly fields: readonly string[];
  readonly size: Size | undefined;
  /** Of the labels in the editor. */
  readonly placement: LabelPlacement;
  /** The classes of a part: the recipe's, the project's and the instance's. */
  part: (name: keyof FilterBarClasses) => string;
}
