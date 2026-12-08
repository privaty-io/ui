import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveQueryValue } from "./create.svelte.js";
import { bar, made, organic, productQuery, said, warnings } from "./products.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const byName = '{"limit":10,"orderBy":[{"field":"name"}]}';
const wines = '{"limit":25,"where":{"category":{"eq":"wine"}}}';

// No effect runs in Node: a test says itself that the address has something to say.
function view(start: string | null = null, options: Parameters<typeof made>[0] = {}) {
  const address = bar(start);
  const { state, changes } = made({ url: address.binding, ...options });
  const follow = (text: string | null): void => {
    address.go(text);
    state.follow(address.binding.read());
  };
  const reasons = (): string[] => changes.map(([reason]) => reason);
  return { address, state, changes, follow, reasons };
}

describe("a view that starts with what the address holds", () => {
  it("is the starting value where the address holds nothing, and writes nothing for it", () => {
    const { address, state, changes } = view(null, { presets: [{ ...organic, initial: true }] });
    expect(state.value).toEqual({ limit: 25, where: { organic: { eq: true } } });
    expect([state.urlIssues, address.written, changes]).toEqual([[], [], []]);
  });

  it("is the query of a valid text as it is: a link says what it says", () => {
    const text = '{"orderBy":[{"field":"name"}]}';
    const { address, state, changes } = view(text, { presets: [{ ...organic, initial: true }] });
    // The page size of a paged view is added, and no fragment of a preset.
    expect(state.value).toEqual({ limit: 25, orderBy: [{ field: "name" }] });
    expect([state.presetState.organic, state.filtered]).toEqual([false, true]);
    expect([state.urlIssues, address.written, changes]).toEqual([[], [], []]);
    expect(resolveQueryValue({ definition: productQuery }, text).value).toEqual(state.value);
  });

  it("is the starting value for a text the definition refuses, and says what was wrong", () => {
    const spy = warnings();
    const { address, state } = view('{"where":{"colour":{"eq":"red"}}}');
    expect(state.value).toEqual({ limit: 25 });
    expect(state.urlIssues.map((issue) => issue.code)).toEqual(["unknown-field"]);
    said(spy, /the address holds what the definition refuses \(unknown-field\)/u);
    // The text stays in the address until the user changes the view.
    expect(address.written).toEqual([]);
    state.page = 2;
    expect([state.urlIssues, address.text()]).toEqual([[], '{"limit":25,"offset":25}']);
  });
});

describe("a view that writes itself to the address", () => {
  it("writes its text after a change, and nothing for the view it starts with", () => {
    const { address, state } = view();
    state.orderBy = [{ field: "name" }];
    state.pageSize = 10;
    state.reset();
    expect(address.written).toEqual([
      ['{"limit":25,"orderBy":[{"field":"name"}]}', undefined],
      [byName, undefined],
      ["", undefined],
    ]);
  });

  it("asks for the entry to be replaced where a page was corrected", () => {
    const { address, state } = view();
    state.page = 3;
    state.table().onpagechange(2, { reason: "correction" });
    expect(address.written.map(([, options]) => options)).toEqual([undefined, { replace: true }]);
  });

  it("writes nothing for a change it refuses, or one that changes nothing", () => {
    const spy = warnings();
    const { address, state } = view();
    state.orderBy = [{ field: "category" }];
    state.clear();
    expect([address.written, spy.mock.calls.length]).toEqual([[], 1]);
  });
});

describe("a view that follows the address", () => {
  it("takes what the address says when it says something else, and writes nothing back", () => {
    const { address, state, changes, follow } = view();
    follow(wines);
    expect([state.where, changes.map(([reason]) => reason)]).toEqual([
      { category: { eq: "wine" } },
      ["url"],
    ]);
    follow(null);
    expect([state.value, state.filtered]).toEqual([{ limit: 25 }, false]);
    expect([address.written, changes.map(([reason]) => reason)]).toEqual([[], ["url", "url"]]);
  });

  it("takes a text it wrote itself earlier: a step back lands on one", () => {
    const { state, follow, reasons } = view();
    state.orderBy = [{ field: "name" }];
    const first = state.text;
    follow(first);
    state.page = 2;
    follow(state.text);
    follow(first);
    expect([state.page, reasons()]).toEqual([1, ["set", "set", "url"]]);
  });
});

describe("a view whose own writes are on their way", () => {
  it("takes nothing while the address says what it said, whatever the state holds meanwhile", () => {
    // A write that is on its way, or one that never arrived: the address has no news.
    const address = bar(wines, false);
    const { state, changes } = made({ url: address.binding });
    state.orderBy = [{ field: "name" }];
    state.follow(address.binding.read());
    expect([state.orderBy, changes.map(([reason]) => reason)]).toEqual([
      [{ field: "name" }],
      ["set"],
    ]);
  });

  it("goes back to no write of its own that arrives while a newer one is on its way", () => {
    const address = bar(null, false);
    const { state, changes } = made({ url: address.binding });
    state.orderBy = [{ field: "name" }];
    const older = state.text;
    state.page = 2;
    const newer = state.text;
    address.go(older);
    state.follow(address.binding.read());
    expect(state.text).toBe(newer);
    address.go(newer);
    state.follow(address.binding.read());
    expect([state.text, changes.map(([reason]) => reason)]).toEqual([newer, ["set", "set"]]);
    // Once it has arrived it is a place like any other: a step back to the older is taken.
    address.go(older);
    state.follow(address.binding.read());
    expect([state.text, changes.at(-1)?.at(0)]).toEqual([older, "url"]);
  });
});

describe("a view that is told what it holds, or what no definition takes", () => {
  it("reports no change for its own text, or for the same query written another way", () => {
    const { state, changes, follow } = view();
    state.pageSize = 10;
    state.orderBy = [{ field: "name" }];
    state.follow(state.text);
    follow('{"orderBy":[{"field":"name"}],"limit":10}');
    expect([state.text, changes.map(([reason]) => reason)]).toEqual([byName, ["set", "set"]]);
  });

  it("goes to the starting value for a text the definition refuses, with its issues", () => {
    const spy = warnings();
    const { state, changes, follow } = view(wines);
    follow("{not json");
    expect([state.value, changes.map(([reason]) => reason)]).toEqual([{ limit: 25 }, ["url"]]);
    expect(state.urlIssues.length).toBeGreaterThan(0);
    expect(spy.mock.calls.length).toBe(1);
    follow(wines);
    expect([state.urlIssues, state.where]).toEqual([[], { category: { eq: "wine" } }]);
  });
});
