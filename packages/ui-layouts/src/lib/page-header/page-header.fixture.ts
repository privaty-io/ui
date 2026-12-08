/** A page header in a box of a width. */
export interface PageHeaderPage {
  width?: string;
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  breadcrumbs?: boolean;
  leading?: boolean;
  actions?: boolean;
  content?: boolean;
  /** Renders a second header, which is a mistake. */
  twice?: boolean;
}

/** What the fixture hands back: the header's element, as `bind:ref` gave it. */
export interface PageHeaderHandle {
  element: () => HTMLDivElement | null | undefined;
}
