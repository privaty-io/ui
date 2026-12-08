import {
  pageOf,
  serializeQuery,
  validateCondition,
  validateQuery,
  withOrderBy,
  withPage,
  withWhere,
  type AnyQueryInput,
  type AnyValidatedQuery,
  type AnyWhereInput,
  type Condition,
  type QueryIssue,
} from "@privaty/query";
import { warn } from "../internal/warn.js";
import { Address } from "./address.svelte.js";
import { nodeOf, whereOf } from "./list.js";
import { fragmentOf, type PresetState } from "./presets.js";
import { read, withFragment, withSearch, type Reading } from "./reading.js";
import { searchNode } from "./search.js";
import { fitted, setupOf, type Setup } from "./starting.js";
import type { AnyQueryState, AnyQueryStateOptions, QueryChangeReason } from "./types.js";

type Order = AnyQueryState["orderBy"];

/** What a state is without what it hands out. */
export type QueryValueState = Omit<AnyQueryState, "table" | "pagination" | "search" | "apply">;

const unordered: Order = [];
const done: readonly QueryIssue[] = [];

/**
 * The value of a query state and its parts. One value is all it holds; the filter's entries, the
 * search text and the presets' states are read from that value each time it is another, so a
 * filter from an address or from the page's own code shows as one built in a bar does.
 */
export class QueryValue implements QueryValueState {
  readonly #options: AnyQueryStateOptions;
  readonly setup: Setup;
  #value: AnyValidatedQuery;
  // A getter and no `$derived`: a server works a derived out once, and a state is written to
  // there as well. Kept for as long as the filter is the same object.
  #read: { where: AnyWhereInput | undefined; reading: Reading } | undefined = undefined;
  readonly #address: Address;

  constructor(options: AnyQueryStateOptions) {
    this.#options = options;
    this.setup = setupOf(options);
    this.#address = new Address(this.setup, options.url);
    this.#value = $state.raw(this.#address.first());
  }

  get value(): AnyValidatedQuery {
    return this.#value;
  }

  get urlIssues(): readonly QueryIssue[] {
    return this.#address.issues;
  }

  get text(): string {
    return serializeQuery(this.#value);
  }

  get definition(): AnyQueryStateOptions["definition"] {
    return this.#options.definition;
  }

  get paginated(): boolean {
    return this.setup.paginated;
  }

  get where(): AnyWhereInput | undefined {
    return this.#value.where;
  }

  set where(where: AnyWhereInput | undefined) {
    this.#assigned(this.#filter(where, "set"), "where");
  }

  get orderBy(): Order {
    return this.#value.orderBy ?? unordered;
  }

  set orderBy(order: Order) {
    this.#assigned(this.order(order, "set"), "orderBy");
  }

  get page(): number {
    return this.paginated ? pageOf(this.#value, this.setup.definition).page : 1;
  }

  set page(page: number) {
    this.#assigned(this.turn(page, "set"), "page");
  }

  get pageSize(): number {
    return pageOf(this.#value, this.setup.definition).pageSize;
  }

  set pageSize(pageSize: number) {
    this.#assigned(this.resize(pageSize, "set"), "pageSize");
  }

  get #reading(): Reading {
    const { where } = this.#value;
    if (this.#read === undefined || this.#read.where !== where) {
      this.#read = { where, reading: read(where, this.setup) };
    }
    return this.#read.reading;
  }

  get entries(): Reading["entries"] {
    return this.#reading.entries;
  }

  get searchText(): string {
    return this.#reading.searchText;
  }

  set searchText(text: string) {
    this.#assigned(this.seek(text, "set"), "searchText");
  }

  get searchFields(): readonly string[] {
    return this.setup.searchFields;
  }

  get presets(): NonNullable<AnyQueryStateOptions["presets"]> {
    return this.#options.presets ?? [];
  }

  get presetState(): Reading["presetState"] {
    return this.#reading.presetState;
  }

  get filtered(): boolean {
    return this.#reading.key !== this.setup.startingKey;
  }

  addCondition(condition: Condition): readonly QueryIssue[] {
    const issues = validateCondition(this.setup.definition, condition);
    if (issues.length > 0) return issues;
    return this.#entries([...this.#nodes(), nodeOf(condition)], "condition");
  }

  replaceCondition(index: number, condition: Condition): readonly QueryIssue[] {
    const place = this.#place(index, "replaceCondition");
    const issues = validateCondition(this.setup.definition, condition);
    if (place === undefined || issues.length > 0) return issues;
    return this.#entries(this.#nodes().with(place, nodeOf(condition)), "condition");
  }

  removeEntry(index: number): void {
    const place = this.#place(index, "removeEntry");
    if (place !== undefined) this.#entries(this.#nodes().toSpliced(place, 1), "condition");
  }

  setPreset(key: string, state: PresetState): void {
    const plan = this.setup.presets.find((preset) => preset.key === key);
    if (plan === undefined || !plan.states.includes(state)) {
      warn("QueryState", `setPreset: no preset "${key}" has the state ${JSON.stringify(state)}.`);
      return;
    }
    const own = new Set(plan.fragments.map(([, fragment]) => fragment.text));
    const next = fragmentOf(plan, state)?.node;
    this.#entries(withFragment(this.#reading.slots, own, next), "preset");
  }

  clear(): void {
    this.#filter(this.setup.starting.where, "clear");
  }

  set(value: AnyQueryInput): readonly QueryIssue[] {
    const result = validateQuery(this.setup.definition, value);
    return result.valid ? this.write(fitted(this.setup, result.query), "set") : result.issues;
  }

  reset(): void {
    this.write(this.setup.starting, "reset");
  }

  canSort(field: string): boolean {
    const { fields } = this.setup.definition;
    const found = Object.hasOwn(fields, field) ? fields[field] : undefined;
    return found?.sortable ?? false;
  }

  /** Writes the search, for whoever says why: the page's assignment, or a search field. */
  seek(text: string, reason: QueryChangeReason): readonly QueryIssue[] {
    const fields = this.setup.searchFields;
    if (fields.length === 0) {
      warn("QueryState", "there are no search fields to search in.");
      return done;
    }
    const trimmed = text.trim();
    const node = trimmed === "" ? undefined : searchNode(fields, trimmed);
    return this.#entries(withSearch(this.#reading.slots, node), reason);
  }

  order(order: Order, reason: QueryChangeReason): readonly QueryIssue[] {
    if (serializeQuery({ orderBy: order }) === serializeQuery({ orderBy: this.orderBy }))
      return done;
    return this.write(withOrderBy(this.#value, order), reason);
  }

  turn(page: number, reason: QueryChangeReason): readonly QueryIssue[] {
    if (!this.#paged("page")) return done;
    return this.write(withPage(this.#value, { page, pageSize: this.pageSize }), reason);
  }

  resize(pageSize: number, reason: QueryChangeReason): readonly QueryIssue[] {
    if (!this.#paged("pageSize")) return done;
    // The first row that was shown is on the page still.
    const page = Math.floor(((this.page - 1) * this.pageSize) / pageSize) + 1;
    return this.write(withPage(this.#value, { page, pageSize }), reason);
  }

  /** The one place the value is written. With issues, nothing is. */
  write(next: AnyQueryInput, reason: QueryChangeReason): readonly QueryIssue[] {
    const result = validateQuery(this.setup.definition, next);
    if (!result.valid) return result.issues;
    if (serializeQuery(result.query) === this.text) return done;
    this.#value = result.query;
    this.#options.onchange?.(result.query, { reason });
    this.#address.write(serializeQuery(result.query), reason);
    return done;
  }

  /** The address says `text`: what it says is taken, where it is news and not what is held. */
  follow(text: string | null | undefined): void {
    const next = this.#address.heard(text, this.text);
    if (next === undefined || serializeQuery(next) === this.text) return;
    this.#value = next;
    this.#options.onchange?.(next, { reason: "url" });
  }

  #nodes(): AnyWhereInput[] {
    return this.#reading.slots.map((slot) => slot.node);
  }

  #place(index: number, method: string): number | undefined {
    const place =
      Number.isInteger(index) && index >= 0 ? this.#reading.places.at(index) : undefined;
    if (place === undefined) warn("QueryState", `${method}: there is no entry ${index}.`);
    return place;
  }

  #paged(part: string): boolean {
    if (!this.paginated) warn("QueryState", `${part}: the view is not paginated.`);
    return this.paginated;
  }

  #entries(nodes: readonly AnyWhereInput[], reason: QueryChangeReason): readonly QueryIssue[] {
    return this.#filter(whereOf(nodes), reason);
  }

  // A filter that is the one there is changes nothing: the page stays where it is.
  #filter(where: AnyWhereInput | undefined, reason: QueryChangeReason): readonly QueryIssue[] {
    if (serializeQuery({ where }) === serializeQuery({ where: this.where })) return done;
    return this.write(withWhere(this.#value, where), reason);
  }

  #assigned(issues: readonly QueryIssue[], part: string): void {
    if (issues.length === 0) return;
    const codes = issues.map((issue) => issue.code).join(", ");
    warn(
      "QueryState",
      `${part} was assigned what the definition refuses (${codes}), and keeps what it had.`,
    );
  }
}
