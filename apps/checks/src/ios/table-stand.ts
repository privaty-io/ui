// Where a table stands down its rows on a phone, at the playground's `/table`, as a finger
// sorts it. WebKit took a table back to its first row whenever its rows were replaced while
// something else in the page changed with them: asked of Safari itself here, where the rows
// of a sorted page are other rows and the page writes its order out beside the table.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import type { Safari } from "./safari.ts";
import { closeTip, out, say, tally } from "./steps.ts";
import { centered, middleOf, tableIn } from "./table.ts";

/** Makes a table low enough to scroll down its rows, and takes it to their end. */
export const lowered = (test: string): string => `${tableIn(test)}
  box.style.height = "240px";
  void scroller.offsetHeight;
  scroller.scrollTop = scroller.scrollHeight;
  return Math.round(scroller.scrollTop);`;

// How far down its rows a table stands, how it is sorted, and the last row it shows.
export const downOf = (test: string): string => `${tableIn(test)}
  const names = [...table.querySelectorAll("tbody th")];
  return {
    top: Math.round(scroller.scrollTop),
    most: Math.round(scroller.scrollHeight - scroller.clientHeight),
    sort: table.querySelector('thead th[data-column="city"]').getAttribute("aria-sort") ?? "none",
    first: names.length > 0 ? names[0].textContent.trim() : "",
    last: names.length > 0 ? names[names.length - 1].textContent.trim() : "",
  };`;

const TEST = "sorted";

export async function standing(safari: Safari): Promise<void> {
  const low = await safari.page(lowered(TEST));
  await safari.page(centered(TEST));
  await pause(1200);
  await closeTip(safari);
  const before = await safari.page(downOf(TEST));
  // The last row is in view where the table stands at its end: the phone has its name.
  const at = await middleOf(
    safari,
    TEST,
    textAt(before, "last") ?? "",
    'thead th[data-column="city"] button',
  );
  await safari.tap(at.x, at.y);
  await pause(1500);
  const after = await safari.page(downOf(TEST));
  await safari.screenshot(`${out}table-3-standing.png`);
  say("the table, sorted where it stood down its rows", JSON.stringify({ at, low, before, after }));
  tally.check(
    "a table that is low enough stands down its rows, and a finger on a header sorts it there",
    numberAt(before, "top") > 0 &&
      textAt(after, "sort") !== textAt(before, "sort") &&
      textAt(after, "first") !== textAt(before, "first"),
    { before, after },
  );
  tally.check(
    "it stands where it stood, with other rows in it",
    numberAt(after, "top") === numberAt(before, "top"),
    { before, after },
  );
}
