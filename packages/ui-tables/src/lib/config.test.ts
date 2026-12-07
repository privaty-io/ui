import { defaultUiConfig, mergeUiConfig, replace, type PartialUiConfig } from "@privaty/ui";
import { describe, expect, expectTypeOf, it } from "vitest";
import { tableIcons, tableLabels, type TableLabels } from "./config.js";

describe("the labels of a table", () => {
  it("are the package's own where the config says nothing", () => {
    const labels = tableLabels(defaultUiConfig);
    expect(labels.empty).toBe("No rows");
    expect(labels.emptyFiltered).toBe("No rows match the filter");
    expect(labels.sorted("Name", "asc")).toBe("Sorted by Name, ascending");
    expect(labels.sorted("Name", "desc")).toBe("Sorted by Name, descending");
    expect([labels.rowCount(1), labels.rowCount(12)]).toEqual(["1 row", "12 rows"]);
    expect(labels.rowSummary(26, 50, 312)).toBe("26\u201350 of 312");
  });

  it("take a few from the config and keep the rest", () => {
    const config = mergeUiConfig(defaultUiConfig, { labels: { table: { empty: "Ingen rækker" } } });
    const labels = tableLabels(config);
    expect(labels.empty).toBe("Ingen rækker");
    expect(labels.loading).toBe("Loading rows");
  });

  it("are typed in the one config, with the package's recipe and default props", () => {
    expectTypeOf<NonNullable<PartialUiConfig["labels"]>["table"]>().toEqualTypeOf<
      Partial<TableLabels> | undefined
    >();
    const config = {
      defaults: { Table: { density: "compact" }, Column: { align: "end" } },
      recipes: { table: { parts: { header: replace("font-ui-strong") } } },
    } satisfies PartialUiConfig;
    expect(mergeUiConfig(defaultUiConfig, config).defaults.Table?.density).toBe("compact");
  });
});

describe("the icons of a table", () => {
  it("are the package's own, and the config's where it names one", () => {
    const own = tableIcons(defaultUiConfig);
    expect(Object.keys(own)).toEqual([
      "sortAscending",
      "sortDescending",
      "edit",
      "delete",
      "reset",
    ]);
    const config = mergeUiConfig(defaultUiConfig, { icons: { edit: own.delete } });
    expect(tableIcons(config).edit).toBe(own.delete);
    expect(tableIcons(config).reset).toBe(own.reset);
  });
});
