import { operatorNames, type OperatorName } from "@privaty/query";
import { defaultUiConfig, mergeUiConfig, replace, type PartialUiConfig } from "@privaty/ui";
import { describe, expect, expectTypeOf, it } from "vitest";
import { queryIcons, queryLabels, type FilterBarLabels } from "./config.js";

describe("the labels of the query UI", () => {
  it("are the package's own where the config says nothing", () => {
    const { filterBar } = queryLabels(defaultUiConfig);
    expect([filterBar.label, filterBar.search, filterBar.add, filterBar.clear]).toEqual([
      "Filters",
      "Search",
      "Filter",
      "Clear filters",
    ]);
    expect(filterBar.issue({ code: "invalid-value", path: [], message: "" })).toBe(
      "Not a valid value",
    );
  });

  it("have a text for every operator of the engine", () => {
    const { operators } = queryLabels(defaultUiConfig).filterBar;
    expectTypeOf<keyof FilterBarLabels["operators"]>().toEqualTypeOf<OperatorName>();
    expect(Object.keys(operators).toSorted()).toEqual(operatorNames.toSorted());
    expect(Object.values(operators).every((text) => text.length > 0)).toBe(true);
  });

  it("take a few of the group, and a few of the operators, from the config", () => {
    const config = mergeUiConfig(defaultUiConfig, {
      labels: { filterBar: { search: "Søg", operators: { eq: "er" } } },
    });
    const { filterBar } = queryLabels(config);
    expect([filterBar.search, filterBar.add]).toEqual(["Søg", "Filter"]);
    expect([filterBar.operators.eq, filterBar.operators.ne]).toEqual(["er", "is not"]);
    expect(filterBar.operatorsForDates.gt).toBe("is after");
  });
});

describe("the config of the query UI", () => {
  it("types the package's labels, recipe, icon and default props in the one config", () => {
    const { filter } = queryIcons(defaultUiConfig);
    const config = {
      labels: { filterBar: { issue: (issue) => issue.code } },
      icons: { filter },
      defaults: { FilterBar: { editorLabelPlacement: "top", size: "sm" } },
      recipes: { filterBar: { parts: { editorFooter: replace("flex justify-start") } } },
    } satisfies PartialUiConfig;
    const merged = mergeUiConfig(defaultUiConfig, config);
    expect(merged.defaults.FilterBar?.size).toBe("sm");
    expect(queryIcons(merged).filter).toBe(filter);
    expect(queryLabels(merged).filterBar.issue({ code: "empty", path: [], message: "" })).toBe(
      "empty",
    );
  });
});
