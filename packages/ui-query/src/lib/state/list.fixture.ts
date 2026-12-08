import type { AnyValidatedQuery } from "@privaty/query";
import type { PartialUiConfig } from "@privaty/ui";
import type { ProductFields } from "./products.fixture.js";
import type { QueryChangeReason, QueryState, QueryStateOptions } from "./types.js";

// The page the tests of a state's hand-outs render: the products, held in the browser, in a
// table or in a plain list with a pagination control, under a search field.

export type Changed = (value: AnyValidatedQuery, detail: { reason: QueryChangeReason }) => void;

export interface ListPage {
  /** Options of the state beside its definition. Five rows to a page and a search by name. */
  options?: Partial<Omit<QueryStateOptions<ProductFields>, "definition" | "onchange">>;
  /** A list that is no table, with core's `Pagination` under it. */
  plain?: boolean;
  /** How many of the twelve products there are. */
  count?: number;
  /** Every column says it sorts, the one the definition refuses as well. */
  sortAll?: boolean;
  /** A config of the test's own around the page. */
  config?: PartialUiConfig;
  onchange?: Changed;
  /** The search field stands in a form, which reports that it was submitted. */
  onsubmit?: () => void;
}

export interface ListApi {
  state: () => QueryState<ProductFields>;
}
