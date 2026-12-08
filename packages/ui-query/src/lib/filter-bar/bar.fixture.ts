import type { AnyValidatedQuery } from "@privaty/query";
import type { PartialUiConfig } from "@privaty/ui";
import type { ProductFields } from "../state/products.fixture.js";
import type { QueryChangeReason, QueryState, QueryStateOptions } from "../state/types.js";
import type { FilterBarProps } from "./types.js";

// The page the tests of the filter bar render: a bar on a state of the products.

export type Changed = (value: AnyValidatedQuery, detail: { reason: QueryChangeReason }) => void;

export interface BarPage {
  /** Options of the state beside its definition. It searches by name. */
  options?: Partial<Omit<QueryStateOptions<ProductFields>, "definition" | "onchange">>;
  /** What the bar is handed beside its state. */
  bar?: Partial<Omit<FilterBarProps, "queryState" | "children">>;
  /** The definition is the metadata a server sent, and no definition. */
  sent?: boolean;
  /** A search field of the page's own, on the same state. */
  outside?: boolean;
  /** A config of the test's own around the page. */
  config?: PartialUiConfig;
  onchange?: Changed;
  /** The bar stands in a form, which reports that it was submitted. */
  onsubmit?: () => void;
}

export interface BarApi {
  state: () => QueryState<ProductFields>;
}
