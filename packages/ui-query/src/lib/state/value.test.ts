import { serializeQuery, validateQuery } from "@privaty/query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveQueryValue } from "./create.svelte.js";
import {
  archived,
  kind,
  made,
  organic,
  productMetadata,
  productQuery,
  said,
  warnings,
} from "./products.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const cheese = { category: { eq: "cheese" } };
const valid = (value: unknown): boolean => validateQuery(productQuery, value).valid;

describe("the value a view starts with", () => {
  it("is a page of the definition's size and nothing else, where the options say nothing", () => {
    const { state } = made();
    expect(state.value).toEqual({ limit: 25 });
    expect([state.page, state.pageSize, state.orderBy, state.where]).toEqual([
      1,
      25,
      [],
      undefined,
    ]);
    expect([state.text, state.paginated]).toEqual(['{"limit":25}', true]);
  });

  it("carries the initial value, the fragment of every preset as it starts, and a limit", () => {
    const { state } = made({
      initialValue: { where: cheese, orderBy: [{ field: "name" }] },
      presets: [organic, archived, { ...kind, initial: "wine" }],
      pageSize: 10,
    });
    expect(state.value).toEqual({
      where: { and: [cheese, { archived: { eq: false } }, { category: { eq: "wine" } }] },
      orderBy: [{ field: "name" }],
      limit: 10,
    });
    expect(state.presetState).toEqual({ organic: false, archived: false, kind: "wine" });
  });

  it("adds no fragment the initial filter holds already, and keeps a page it names", () => {
    const { state } = made({
      initialValue: { where: { archived: { eq: false } }, limit: 5, offset: 10 },
      presets: [archived],
    });
    expect(state.value).toEqual({ where: { archived: { eq: false } }, limit: 5, offset: 10 });
    expect([state.page, state.pageSize]).toEqual([3, 5]);
  });
});

describe("a view that starts otherwise", () => {
  it("has no limit and no page where the view is not paged, unless the initial value has one", () => {
    expect(made({ paginated: false, pageSize: 10 }).state.value).toEqual({});
    const { state } = made({ paginated: false, initialValue: { limit: 40, offset: 80 } });
    expect([state.value, state.page]).toEqual([{ limit: 40 }, 1]);
  });

  it("says what it cannot start with, and starts without it", () => {
    const spy = warnings();
    const { state } = made({ pageSize: 500, initialValue: { where: { shelf: { eq: 1 } } } });
    expect(state.value).toEqual({ limit: 25 });
    expect(spy.mock.calls.map((call) => String(call.at(0)))).toEqual([
      expect.stringMatching(/pageSize is a whole number/u),
      expect.stringMatching(/refuses initialValue/u),
    ]);
  });
});

describe("resolveQueryValue", () => {
  const options = { definition: productQuery, presets: [archived], pageSize: 10 };
  const text = serializeQuery({ where: cheese, orderBy: [{ field: "price", direction: "desc" }] });

  it("gives the starting value for no text, as a state of the same options holds it", () => {
    const starting = resolveQueryValue(options);
    expect(starting).toEqual({
      value: { where: { archived: { eq: false } }, limit: 10 },
      issues: [],
    });
    expect(resolveQueryValue(options, "").value).toEqual(starting.value);
    expect(resolveQueryValue(options, null).value).toEqual(made(options).state.value);
  });

  it("takes a valid text as it is, with the page size where it names none", () => {
    expect(resolveQueryValue(options, text)).toEqual({
      value: { where: cheese, orderBy: [{ field: "price", direction: "desc" }], limit: 10 },
      issues: [],
    });
    expect(resolveQueryValue({ ...options, paginated: false }, '{"offset":20}').value).toEqual({});
  });

  it("gives the starting value and the engine's issues for a text that is not valid", () => {
    const refused = resolveQueryValue(options, '{"where":{"shelf":{"eq":1}}}');
    expect(refused.value).toEqual(resolveQueryValue(options).value);
    expect(refused.issues.map((issue) => issue.code)).toEqual(["unknown-field"]);
    expect(resolveQueryValue(options, "{not json").issues.map((issue) => issue.code)).toEqual([
      "malformed-text",
    ]);
  });
});

describe("the parts of the value", () => {
  it("returns to the first page for another filter or another order, and keeps the rest", () => {
    const { state, changes } = made({ pageSize: 10 });
    state.page = 4;
    state.where = cheese;
    expect([state.page, state.pageSize, state.where]).toEqual([1, 10, cheese]);
    state.page = 4;
    state.orderBy = [{ field: "price", direction: "desc" }];
    expect(state.value).toEqual({
      where: cheese,
      orderBy: [{ field: "price", direction: "desc" }],
      limit: 10,
    });
    expect(changes.map(([reason]) => reason)).toEqual(["set", "set", "set", "set"]);
  });

  it("keeps the first row on the page as the page size changes", () => {
    const { state } = made({ pageSize: 10 });
    state.page = 5;
    state.pageSize = 20;
    expect([state.page, state.pageSize, state.value.offset]).toEqual([3, 20, 40]);
    state.pageSize = 100;
    expect([state.page, state.value.offset]).toEqual([1, undefined]);
  });
});

describe("a part that is assigned", () => {
  it("changes nothing, and reports nothing, for a part that is what it was", () => {
    const { state, changes } = made({ initialValue: { where: cheese } });
    state.page = 3;
    state.where = { category: { eq: "cheese" } };
    state.orderBy = [];
    state.page = 3;
    expect([state.page, changes.length]).toEqual([3, 1]);
  });

  it("keeps what it had, and says so, for a part the definition refuses", () => {
    const spy = warnings();
    const { state, changes } = made();
    state.where = { shelf: { eq: 1 } };
    state.orderBy = [{ field: "category" }];
    state.page = 0;
    state.pageSize = 101;
    expect([state.value, changes]).toEqual([{ limit: 25 }, []]);
    expect(
      spy.mock.calls.map((call) => String(call.at(0)).replace(/^.*QueryState: /u, "")),
    ).toEqual([
      "where was assigned what the definition refuses (unknown-field), and keeps what it had.",
      "orderBy was assigned what the definition refuses (not-sortable), and keeps what it had.",
      "page was assigned what the definition refuses (invalid-offset), and keeps what it had.",
      "pageSize was assigned what the definition refuses (invalid-limit), and keeps what it had.",
    ]);
  });

  it("has one page where the view is not paged, and says so of a page it is assigned", () => {
    const spy = warnings();
    const { state } = made({ paginated: false });
    state.page = 2;
    expect([state.page, state.value]).toEqual([1, {}]);
    said(spy, /page: the view is not paginated/u);
  });

  it("says which fields rows can be ordered by", () => {
    const { state } = made();
    expect(["name", "category", "shelf", "constructor"].map((name) => state.canSort(name))).toEqual(
      [true, false, false, false],
    );
  });
});

describe("the whole value", () => {
  it("is replaced by a valid one, and kept with the issues of one that is not", () => {
    const { state, changes } = made({ pageSize: 10 });
    expect(state.set({ where: cheese, offset: 20 })).toEqual([]);
    expect(state.value).toEqual({ where: cheese, limit: 10, offset: 20 });
    expect(state.set({ limit: 1000 }).map((issue) => issue.code)).toEqual(["invalid-limit"]);
    expect(state.value).toEqual({ where: cheese, limit: 10, offset: 20 });
    expect(changes.map(([reason]) => reason)).toEqual(["set"]);
  });

  it("returns to what the view started with", () => {
    const { state, changes } = made({ presets: [archived], pageSize: 10 });
    const starting = state.value;
    state.set({ where: cheese, orderBy: [{ field: "name" }], limit: 50, offset: 50 });
    state.reset();
    expect(state.value).toBe(starting);
    expect(changes.map(([reason]) => reason)).toEqual(["set", "reset"]);
  });
});

describe("a state, whatever is asked of it", () => {
  it("is valid after everything a state can be asked to do", () => {
    const { state } = made({ presets: [organic, archived, kind], searchFields: ["name"] });
    const steps: (() => unknown)[] = [
      () => state.addCondition({ field: "price", operator: "gte", value: 10 }),
      () => state.addCondition({ field: "price", operator: "gte", value: "ten" }),
      () => (state.searchText = "brie"),
      () => {
        state.setPreset("kind", "food");
      },
      () => state.replaceCondition(0, { field: "name", operator: "eq", value: "Brie" }),
      () => (state.page = 3),
      () => state.set({ offset: -1 }),
      () => {
        state.removeEntry(0);
        state.clear();
      },
    ];
    const after = steps.map((step) => {
      step();
      return valid(state.value);
    });
    expect(after).toEqual(steps.map(() => true));
  });

  it("works from metadata that came as data, as from the definition", () => {
    const options = { presets: [archived], searchFields: ["name"], pageSize: 10 };
    const [typed, plain] = [made(options), made({ ...options, definition: productMetadata })];
    for (const { state } of [typed, plain]) {
      state.addCondition({ field: "price", operator: "lt", value: 20 });
      state.searchText = "brie";
      state.setPreset("archived", true);
      state.orderBy = [{ field: "price", direction: "desc" }];
    }
    expect(plain.state.value).toEqual(typed.state.value);
    expect(plain.state.entries).toEqual(typed.state.entries);
    expect(plain.changes).toEqual(typed.changes);
    expect(plain.state.definition).toBe(productMetadata);
  });
});
