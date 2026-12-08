import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { made, said, warnings } from "./products.fixture.js";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("what a state hands a search field", () => {
  it("is one object, labelled by the package where no config says otherwise", () => {
    const { state } = made({ searchFields: ["name"] });
    const search = state.search();
    expect(state.search()).toBe(search);
    expect([search.value, search.label, search.placeholder]).toEqual(["", "Search", "Search"]);
    expect(Object.keys(search)).toEqual([
      "value",
      "label",
      "placeholder",
      "onvaluechange",
      "onvaluecommit",
      "onkeydown",
    ]);
  });

  it("writes what is typed once the typing has stopped for a moment", () => {
    const { state, changes } = made({ searchFields: ["name"] });
    const search = state.search();
    search.onvaluechange("b");
    vi.advanceTimersByTime(299);
    search.onvaluechange("br ");
    vi.advanceTimersByTime(299);
    expect([search.value, state.searchText, changes]).toEqual(["br ", "", []]);
    vi.advanceTimersByTime(1);
    // The field keeps the space that was typed: the search is the text without it.
    expect([search.value, state.searchText]).toEqual(["br ", "br"]);
    expect(changes.map(([reason]) => reason)).toEqual(["search"]);
  });

  it("waits as long as the option says", () => {
    const { state } = made({ searchFields: ["name"], searchDebounce: 50 });
    state.search().onvaluechange("brie");
    vi.advanceTimersByTime(50);
    expect(state.searchText).toBe("brie");
  });
});

describe("a search that is sent", () => {
  it("writes at once for Enter and the clear button, and lets go of what waited", () => {
    const { state, changes } = made({ searchFields: ["name"] });
    const search = state.search();
    search.onvaluechange("bri");
    search.onvaluecommit("brie");
    expect([state.searchText, search.value]).toEqual(["brie", "brie"]);
    vi.advanceTimersByTime(1000);
    search.onvaluecommit("");
    expect([state.searchText, changes.map(([reason]) => reason)]).toEqual([
      "",
      ["search", "search"],
    ]);
  });

  it("shows a search from elsewhere, unless it is being typed in at that moment", () => {
    const { state } = made({ searchFields: ["name"] });
    const search = state.search();
    search.onvaluecommit("brie ");
    state.clear();
    expect(search.value).toBe("");
    state.searchText = "feta";
    expect(search.value).toBe("feta");
    search.onvaluechange("fet");
    state.searchText = "gouda";
    expect(search.value).toBe("fet");
    vi.advanceTimersByTime(300);
    expect([search.value, state.searchText]).toEqual(["fet", "fet"]);
  });
});

describe("a search field beside what it does not search", () => {
  it("keeps Enter from submitting a form, and leaves the other keys alone", () => {
    const { onkeydown } = made({ searchFields: ["name"] }).state.search();
    const pressed = ["Enter", "a"].map((key) => {
      const event = { key, preventDefault: vi.fn<() => void>() };
      onkeydown(event as unknown as KeyboardEvent);
      return event.preventDefault.mock.calls.length;
    });
    expect(pressed).toEqual([1, 0]);
  });

  it("writes nothing where the state has no search fields, and says so once", () => {
    const spy = warnings();
    const { state, changes } = made();
    const search = state.search();
    state.search().onvaluechange("brie");
    search.onvaluecommit("brie");
    vi.advanceTimersByTime(300);
    expect([search.value, changes]).toEqual(["", []]);
    said(spy, /search\(\): the state has no search fields/u);
  });

  it("lets go of what waits when the state is let go of", () => {
    const { state, changes } = made({ searchFields: ["name"] });
    state.search().onvaluechange("brie");
    state.dispose();
    vi.advanceTimersByTime(300);
    expect(changes).toEqual([]);
  });
});
