// What only a phone shows: Safari in the iOS Simulator at the playground's `/keyboard`, for the
// on-screen keyboard no test browser has, and at `/table`, for a finger on a scroller.
// Everything is found and pressed as the phone sees it, with a real touch. Each state is read
// twice: what the page reports, and where the phone says things stand on its screen, which no
// quirk of the page's own coordinates reaches.
// usage: IOS_UDID=… node src/ios/keyboard.ts
import { inTurn, pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import { inAModal, modals } from "./modals.ts";
import { focusOn, MOVED, reveal, WATCH } from "./page.ts";
import { film } from "./film.ts";
import { onTheFilterBar } from "./filter-bar.ts";
import { Safari } from "./safari.ts";
import { onTheNavigation } from "./layout-nav.ts";
import { onTheSidebar } from "./layout-sidebar.ts";
import { onTheLayouts } from "./layouts.ts";
import { onTheTable } from "./table.ts";
import {
  closeTip,
  laidOut,
  out,
  press,
  quietly,
  say,
  section,
  state,
  tally,
  writeDown,
} from "./steps.ts";

const server = process.env.APPIUM_SERVER ?? "http://127.0.0.1:4723";
const playground = process.env.PLAYGROUND ?? "http://127.0.0.1:4173";
const url = `${playground}/keyboard`;

// The drag the modals are tried with, on the page itself: it has to scroll the page, or a
// page that stays still under it says nothing.
async function draggedPage(safari: Safari): Promise<void> {
  await closeTip(safari);
  await safari.page(MOVED);
  await safari.drag(200, 560, 440);
  await pause(1200);
  const moved = await safari.page(MOVED);
  const moves: unknown[] = Array.isArray(moved) ? moved : [];
  say("the page, dragged", JSON.stringify(moves.slice(0, 8)));
  tally.check("a finger dragged on the page scrolls it", moves.length > 0, moves.length);
}

// The box of a field is lower than a finger's hit target, and takes a press a little above
// itself. The phone moves a touch to what is near it by rules of its own, so what the page was
// pressed on is written down and not held to anything: the field having the focus is.
async function aboveTheBox(safari: Safari, label: string): Promise<void> {
  // The page was scrolled back to its start, and the phone gives a field below its screen a
  // place all the same.
  await safari.page(reveal(label));
  await pause(800);
  const frame = (await safari.frames({ type: "TextField", label })).at(-1);
  if (frame === undefined) {
    tally.check("a press just above the box of a field reaches the field", false, "no field");
    return;
  }
  const [x, y] = [frame.x + frame.width / 2, frame.y - 3];
  let landed = false;
  await inTurn(["tap", "touch"] as const, async (way) => {
    if (landed) return;
    await closeTip(safari);
    if (way === "tap") await safari.tap(x, y);
    else await safari.touch(x, y);
    await pause(2500);
    landed = (await safari.page(`return ${focusOn(label)};`)) === true;
  });
  await state(safari, "4-above-the-box");
  tally.check("a press just above the box of a field reaches the field", landed, { frame, y });
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
}

// A field in the page itself: the browser is left to it.
async function inThePage(safari: Safari): Promise<void> {
  const before = await state(safari, "1-loaded", true);
  await draggedPage(safari);
  const label = "A field in the page";
  const how = await press(safari, { type: "TextField", label }, focusOn(label));
  const typing = await state(safari, "2-field-in-the-page", true);
  const heights = [before, typing].map((read) => numberAt(read.page, "visual", "height"));
  tally.check("a press on a field reaches the page", how !== "nothing", how);
  tally.check("the keyboard comes up for a finger on a field", typing.keyboard !== null);
  tally.check(
    "the visual viewport is lower by it",
    (heights.at(1) ?? 0) < (heights.at(0) ?? 0) - 100,
    heights,
  );
  const focused = textAt(typing.page, "focused");
  tally.check("the field that was pressed has the focus", focused === `INPUT ${label}`, focused);
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
  const away = await state(safari, "3-keyboard-away");
  tally.check("the keyboard goes when the field is left", away.keyboard === null, away.keyboard);
  await aboveTheBox(safari, label);
  section("the page", 0);
}

const udid = process.env.IOS_UDID ?? "";
const safari = await Safari.open(server, udid, url);
const cut = film(udid, `${out}run.mov`);
await pause(3000);
try {
  await laidOut(safari);
  await closeTip(safari);
  await safari.page(WATCH);
  await inThePage(safari);
  await inTurn(modals, (modal) => inAModal(safari, modal, url));
  await onTheTable(safari, playground);
  await onTheLayouts(safari, playground);
  await onTheNavigation(safari, playground);
  await onTheSidebar(safari, playground);
  await onTheFilterBar(safari, playground);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  tally.check("the run came to its end", false, message.slice(0, 600));
  await safari.screenshot(`${out}where-it-stopped.png`).catch(quietly);
} finally {
  writeDown();
  await cut();
  await safari.close().catch(quietly);
}
tally.end();
