import { afterEach, describe, expect, it, vi } from "vitest";
import { archived, kind, made, organic, presets, said, warnings } from "./products.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the state of a preset", () => {
  it("is on while its fragment is in the filter, for a toggle with one for on", () => {
    const { state, changes } = made({ presets });
    expect(state.presetState.organic).toBe(false);
    state.setPreset("organic", true);
    expect(state.presetState.organic).toBe(true);
    expect(state.where).toEqual({ and: [{ archived: { eq: false } }, { organic: { eq: true } }] });
    state.setPreset("organic", false);
    expect(state.where).toEqual({ archived: { eq: false } });
    expect(changes.map(([reason]) => reason)).toEqual(["preset", "preset"]);
  });

  it("is off while its fragment is in the filter, for a toggle with one for off alone", () => {
    const { state } = made({ presets: [archived] });
    expect([state.presetState.archived, state.where]).toEqual([false, { archived: { eq: false } }]);
    state.setPreset("archived", true);
    expect([state.presetState.archived, state.where]).toEqual([true, undefined]);
  });

  it("is the option whose fragment is in the filter, and the one without where none is", () => {
    const { state } = made({ presets: [kind] });
    expect(state.presetState.kind).toBe("all");
    state.setPreset("kind", "food");
    expect(state.where).toEqual({ category: { in: ["cheese", "bread"] } });
    state.setPreset("kind", "wine");
    expect([state.presetState.kind, state.where]).toEqual(["wine", { category: { eq: "wine" } }]);
    state.setPreset("kind", "all");
    expect([state.presetState.kind, state.where]).toEqual(["all", undefined]);
  });
});

describe("a preset in the filter", () => {
  it("keeps its place in the filter as it changes, and is no chip", () => {
    const { state } = made({
      presets: [kind, organic],
      initialValue: { where: { price: { lt: 9 } } },
    });
    state.setPreset("kind", "wine");
    state.setPreset("organic", true);
    state.setPreset("kind", "food");
    expect(state.where).toEqual({
      and: [
        { price: { lt: 9 } },
        { category: { in: ["cheese", "bread"] } },
        { organic: { eq: true } },
      ],
    });
    expect(state.entries).toEqual([
      { kind: "condition", condition: { field: "price", operator: "lt", value: 9 } },
    ]);
  });

  it("is read from a filter that came from elsewhere, whatever the order of its members", () => {
    const { state } = made({
      presets: [
        organic,
        { key: "cheap", label: "Cheap wine", on: { category: { eq: "wine" }, price: { lt: 9 } } },
      ],
    });
    state.where = {
      and: [{ price: { lt: 9 }, category: { eq: "wine" } }, { organic: { eq: true } }],
    };
    expect([state.presetState, state.entries]).toEqual([{ organic: true, cheap: true }, []]);
  });

  it("returns to how the view started with the filter, and is not filtered then", () => {
    const { state } = made({ presets });
    state.setPreset("archived", true);
    state.setPreset("kind", "wine");
    expect(state.filtered).toBe(true);
    state.clear();
    expect([state.presetState, state.filtered]).toEqual([
      { organic: false, archived: false, kind: "all" },
      false,
    ]);
  });
});

describe("a state no preset has", () => {
  it("refuses a state the preset does not have, and a preset there is none of", () => {
    const spy = warnings();
    const { state, changes } = made({ presets });
    state.setPreset("kind", "beer");
    state.setPreset("organic", "yes");
    state.setPreset("fresh", true);
    expect([changes, spy.mock.calls.length]).toEqual([[], 3]);
  });
});

describe("a preset that cannot be told apart", () => {
  it("contributes nothing where its fragment is a bare list of conditions", () => {
    const spy = warnings();
    const fragment = { and: [{ category: { eq: "wine" } }, { price: { lt: 9 } }] };
    const { state } = made({
      presets: [{ key: "cheap", label: "Cheap wine", on: fragment, initial: true }],
    });
    said(spy, /preset "cheap" is a bare "and" list/u);
    state.setPreset("cheap", true);
    expect([state.where, state.presetState]).toEqual([undefined, { cheap: false }]);
  });

  it("is warned of where its fragment is another preset's, or the definition refuses it", () => {
    const spy = warnings();
    made({ presets: [organic, { ...organic, key: "bio" }] });
    said(spy, /two fragments of the presets are equal/u);
    spy.mockClear();
    made({ presets: [{ key: "shelf", label: "Top shelf", on: { shelf: { eq: 1 } } }] });
    said(spy, /refuses a fragment of the preset "shelf"/u);
  });

  it("shows the option it starts with where every option has a fragment and none is there", () => {
    const spy = warnings();
    const { state } = made({
      presets: [{ ...kind, options: kind.options.slice(1) }],
    });
    said(spy, /select preset "kind" needs exactly one option without a fragment/u);
    expect(state.where).toEqual({ category: { eq: "wine" } });
    state.where = undefined;
    expect(state.presetState).toEqual({ kind: "wine" });
  });
});
