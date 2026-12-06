import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { fakeRowsSource } from "../testing.js";
import { measured, part, parts, show } from "../testing/page.fixture.js";
import { people, wide, type Person } from "./table.fixture.js";

const area = (): HTMLElement => part("table.scroll");

/** How far the header of a column stands from the end of the columns pinned to the start. */
function afterPins(field: string): number {
  const headers = parts("table.header");
  const header = headers.find((candidate) => candidate.dataset.column === field);
  const pins = headers.filter((candidate) => candidate.dataset.pin === "start");
  const edge = Math.max(...pins.map((pin) => pin.getBoundingClientRect().right));
  return Math.round((header?.getBoundingClientRect().left ?? Number.NaN) - edge);
}

afterEach(() => {
  cleanup();
});

describe("a table that starts at a column", () => {
  it("stands with that column first among those that scroll", async () => {
    await show({ columns: wide, box: "w-[44rem]", initialColumn: "note" });
    await measured();
    await expect.poll(() => [afterPins("note"), area().scrollLeft]).toEqual([0, 192]);
  });

  it("stands there again when its first rows have come", async () => {
    const rows = fakeRowsSource<Person>();
    await show({ rows, columns: wide, box: "w-[44rem]", initialColumn: "note" });
    await measured();
    // Not the user: nothing was pressed, turned or touched.
    area().scrollLeft = 0;
    rows.finish(people);
    await expect.poll(() => [parts("table.row").length, afterPins("note")]).toEqual([3, 0]);
  });

  it("is the user's to move from the moment they do anything to it", async () => {
    const rows = fakeRowsSource<Person>();
    await show({ rows, columns: wide, box: "w-[44rem]", initialColumn: "note" });
    await measured();
    area().dispatchEvent(new WheelEvent("wheel", { deltaX: -192, bubbles: true }));
    area().scrollLeft = 40;
    rows.finish(people);
    await expect.poll(() => parts("table.row").length).toBe(3);
    await measured();
    expect(area().scrollLeft).toBe(40);
  });
});
