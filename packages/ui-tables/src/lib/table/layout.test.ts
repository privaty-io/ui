import { describe, expect, it } from "vitest";
import {
  arranged,
  groupCells,
  hasGroups,
  lengthOf,
  pinnedRoom,
  pinsOf,
  widthStyle,
  type Placed,
} from "./layout.js";

function column(field: string, given: Partial<Placed> = {}): Placed {
  return { field, pin: undefined, width: undefined, group: undefined, ...given };
}

const fields = (columns: readonly Placed[]): string =>
  columns.map((entry) => entry.field).join(" ");
const declared = (entry: Placed): string => entry.width ?? "0px";

describe("the order of a table's columns", () => {
  it("has what is pinned at its edge, each side in the order written", () => {
    const columns = [
      column("a"),
      column("b", { pin: "end" }),
      column("c", { pin: "start" }),
      column("d"),
      column("e", { pin: "end" }),
      column("f", { pin: "start" }),
    ];
    expect(fields(arranged(columns))).toBe("c f a d b e");
  });
});

describe("a length added up", () => {
  it.for([
    [[], "0px"],
    [[40, 60.5], "100.5px"],
    [["8rem"], "calc(8rem)"],
    [["8rem", 40, "10ch"], "calc(8rem + 40px + 10ch)"],
  ] as const)("%j is %s", ([parts, length]) => {
    expect(lengthOf(parts)).toBe(length);
  });
});

const pinnedBoth = arranged([
  column("name", { pin: "start", width: "10rem" }),
  column("code", { pin: "start", width: "4rem" }),
  column("city"),
  column("total", { pin: "end", width: "6rem" }),
  column("state", { pin: "end", width: "5rem" }),
]);

describe("the pins of a table", () => {
  it("stand as far from their edge as the pinned columns before them are wide", () => {
    const pins = pinsOf(pinnedBoth, declared);
    expect([...pins.keys()]).toEqual(["name", "code", "state", "total"]);
    expect(pins.get("name")).toEqual({ side: "start", offset: "0px", edge: false, lead: true });
    expect(pins.get("code")).toEqual({
      side: "start",
      offset: "calc(10rem)",
      edge: true,
      lead: false,
    });
    expect(pins.get("state")).toEqual({ side: "end", offset: "0px", edge: false, lead: false });
    expect(pins.get("total")).toEqual({
      side: "end",
      offset: "calc(5rem)",
      edge: true,
      lead: false,
    });
    expect(pins.has("city")).toBe(false);
  });

  it("count in what was measured where there is a measure", () => {
    const pins = pinsOf(pinnedBoth, (entry) => (entry.field === "name" ? 161.5 : declared(entry)));
    expect(pins.get("code")?.offset).toBe("161.5px");
    expect(pinnedRoom("start", pinnedBoth, () => 50)).toBe("100px");
    expect(pinnedRoom("end", pinnedBoth, declared)).toBe("calc(6rem + 5rem)");
  });
});

describe("the pins beside what a table adds", () => {
  it("stand clear of what the table itself has at an edge", () => {
    const room = { start: ["var(--ui-table-toggle-room)"], end: [72] };
    const pins = pinsOf(pinnedBoth, declared, room);
    expect(["name", "code", "state", "total"].map((field) => pins.get(field)?.offset)).toEqual([
      "calc(var(--ui-table-toggle-room))",
      "calc(var(--ui-table-toggle-room) + 10rem)",
      "72px",
      "calc(72px + 5rem)",
    ]);
    expect([pins.get("name")?.lead, pins.get("code")?.edge, pins.get("total")?.edge]).toEqual([
      true,
      true,
      true,
    ]);
    expect([
      pinnedRoom("start", pinnedBoth, declared, room),
      pinnedRoom("end", [], declared, room),
    ]).toEqual(["calc(var(--ui-table-toggle-room) + 10rem + 4rem)", "72px"]);
  });
});

describe("the group row", () => {
  it("has one header over neighbors that share a group, and a place for every other column", () => {
    const columns = arranged([
      column("name"),
      column("jan", { group: "2027" }),
      column("feb", { group: "2027" }),
      column("mar", { group: "2028" }),
      column("note"),
      column("apr", { group: "2027" }),
    ]);
    expect(groupCells(columns).map((cell) => [cell.label, fields(cell.columns)])).toEqual([
      [undefined, "name"],
      ["2027", "jan feb"],
      ["2028", "mar"],
      [undefined, "note"],
      ["2027", "apr"],
    ]);
  });

  it("is left by a pinned column, and is there only for a column that scrolls", () => {
    const pinned = [column("jan", { group: "2027", pin: "start", width: "4rem" })];
    expect(hasGroups(pinned)).toBe(false);
    const columns = arranged([column("feb", { group: "2027" }), ...pinned]);
    expect(hasGroups(columns)).toBe(true);
    expect(groupCells(columns).map((cell) => cell.label)).toEqual([undefined, "2027"]);
  });
});

describe("the width of a column", () => {
  it("is held from both sides, and left alone where none is declared", () => {
    expect(widthStyle("8rem")).toBe("width: 8rem; min-width: 8rem; max-width: 8rem");
    expect(widthStyle(column("name").width)).toBeUndefined();
  });
});
