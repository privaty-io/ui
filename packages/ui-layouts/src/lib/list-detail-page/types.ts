import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export type ListDetailPageCloseReason = "back";

export interface ListDetailPageOpenDetail {
  reason: ListDetailPageCloseReason;
}

/** The argument of the `detail` snippet. */
export interface DetailArgs {
  /** Goes back to the list, as the back control does. */
  close: () => void;
}

export interface ListDetailPageClasses {
  list?: ClassValue | null;
  detail?: ClassValue | null;
  /** The row of the back control and `detailTitle`. */
  header?: ClassValue | null;
  /** Lands on the header that draws `detailTitle`. */
  title?: ClassValue | null;
  back?: ClassValue | null;
  empty?: ClassValue | null;
}

/**
 * A list of entries beside the entry that is chosen. On a compact viewport one pane shows at a
 * time, with a way back. The page opens a detail by setting `open`. Rest props go to the root.
 */
export interface ListDetailPageProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /**
   * Bindable. A detail is being shown. On a compact viewport it decides which pane is seen. A
   * function binding can refuse going back. Default `false`.
   */
  open?: boolean;
  /** Heading of the list pane, and the page's `<h1>`. */
  listTitle?: string | Snippet;
  /** Heading of the detail pane, an `<h2>`. */
  detailTitle?: string | Snippet;
  /** Makes the back control a link to this address. Without it, it sets `open` to `false`. */
  backHref?: string;
  /** The entries to pick from. */
  list: Snippet;
  /** The chosen entry. Rendered while `open`. */
  detail: Snippet<[DetailArgs]>;
  /** What the detail pane shows while nothing is open. Default: an `EmptyState`. */
  empty?: Snippet;
  /** Fires when the user went back to the list. Opening is the page's own doing. */
  onopenchange?: (open: boolean, detail: ListDetailPageOpenDetail) => void;
  class?: ClassValue | null;
  classes?: ListDetailPageClasses;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}
