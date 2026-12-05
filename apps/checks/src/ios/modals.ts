// Each modal of the playground's `/keyboard` under a finger and the phone's keyboard: where
// it stands on the screen, whether its field can be seen, and whether the page behind it
// stays where it is.
import { pause } from "../in-turn.ts";
import { at, numberAt, textAt } from "../json.ts";
import {
  BACKDROP,
  focusOn,
  MODAL_OPEN,
  MOVED,
  READ,
  reveal,
  SCROLLED,
  SHIFTED,
  toggle,
  WATCH,
} from "./page.ts";
import type { Frame, Safari } from "./safari.ts";
import {
  bottom,
  closeTip,
  laidOut,
  one,
  ownButton,
  press,
  say,
  section,
  state,
  tally,
} from "./steps.ts";
import type { State } from "./steps.ts";
import { stripUnder } from "./strip.ts";

export interface Modal {
  /** The text of the button that opens it, and the start of its file names. */
  name: string;
  /** On the bottom edge, at a side from top to bottom, or in the middle. */
  stands: "bottom" | "side" | "middle";
  /** Whether its text field takes the focus as it opens, where the pointer is a finger. */
  focusesField: boolean;
  footer: boolean;
}

export const modals: readonly Modal[] = [
  { name: "Sheet", stands: "bottom", focusesField: false, footer: true },
  { name: "Popover", stands: "bottom", focusesField: false, footer: false },
  { name: "Drawer", stands: "side", focusesField: false, footer: true },
  { name: "Bottom drawer", stands: "bottom", focusesField: false, footer: true },
  { name: "Dialog", stands: "middle", focusesField: true, footer: true },
];

const surface = { where: 'label CONTAINS "web dialog"' };
const slug = (modal: Modal): string => modal.name.toLowerCase().replaceAll(" ", "-");

/** The page loaded afresh, with nothing open and the keyboard away. */
async function fresh(safari: Safari, url: string, more: boolean): Promise<void> {
  await safari.go(url);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  await safari.page(WATCH);
  if (more) await safari.page(toggle("More fields"));
}

async function opened(safari: Safari, modal: Modal, name: string): Promise<State> {
  // A button that opens something is no `Button` to the phone, and a link of the navigation
  // has the same name.
  const how = await press(safari, { type: "Other", label: modal.name }, MODAL_OPEN);
  const open = await state(safari, name);
  tally.check(`${modal.name}: opens for a finger`, at(open.page, "surface") !== null, how);
  return open;
}

// A sheet never opens with the focus in a text field, a drawer not under a finger, a dialog
// always: a keyboard that comes up with the modal takes half of one that fills a phone.
function focusAsItOpens(modal: Modal, open: State): void {
  const focused = textAt(open.page, "focused") ?? "";
  const says = modal.focusesField ? "its field takes the focus" : "no field takes the focus";
  const right = focused.startsWith("INPUT") === modal.focusesField;
  tally.check(`${modal.name}: ${says} as it opens`, right, focused);
  if (open.keyboard !== null) tally.note(`${modal.name}: the keyboard is up as it opens`);
}

// A finger put down on the modal's lower edge and moved up, as one that scrolls a page. The
// page behind is to stay where it is: no scroll of it and none of what can be seen.
async function dragged(safari: Safari, modal: Modal, when: string): Promise<void> {
  const frame = await one(safari, surface);
  if (frame === null) {
    tally.check(`${modal.name}, ${when}: is on the screen to be dragged`, false);
    return;
  }
  await safari.page(MOVED);
  const y = bottom(frame) - 10;
  await safari.drag(frame.x + 60, y, y - 120);
  await pause(1200);
  const moved = await safari.page(MOVED);
  const moves: unknown[] = Array.isArray(moved) ? moved : [moved];
  say(`${modal.name}, ${when}: dragged`, JSON.stringify({ frame, moves }));
  const still = moves.length === 0;
  tally.check(`${modal.name}, ${when}: a finger dragged on it leaves the page still`, still, [
    moves.length,
    ...moves.slice(0, 4),
  ]);
  const open = (await safari.page(`return ${MODAL_OPEN};`)) === true;
  tally.check(`${modal.name}, ${when}: it is still open after the drag`, open);
}

interface Typing {
  before: unknown;
  after: State;
}

// A press on a field of the modal, with what the page reported right before it.
async function typed(safari: Safari, modal: Modal, label: string, name: string): Promise<Typing> {
  await safari.page(SHIFTED);
  await safari.page(reveal(label));
  const first = await safari.page(SCROLLED);
  await pause(600);
  // Whether the field stayed where it was brought: what holds the field with the focus in
  // sight must not take another one away again.
  const kept = { first, later: await safari.page(SCROLLED), since: await safari.page(SHIFTED) };
  say(`${name}, ${label} brought into view`, JSON.stringify(kept));
  const before = await safari.page(READ);
  const how = await press(safari, { type: "TextField", label }, focusOn(label));
  const after = await state(safari, name, true);
  const focused = textAt(after.page, "focused");
  const said = `${modal.name}, ${label}`;
  tally.check(
    `${said}: the keyboard comes up for a finger on the field`,
    after.keyboard !== null,
    how,
  );
  tally.check(`${said}: the field has the focus`, focused === `INPUT ${label}`, focused);
  // A field the phone has pushed off its screen is one it does not call visible.
  const field = await one(safari, { type: "TextField", label, where: "visible == 1" });
  const web = await one(safari, { type: "WebView" });
  const seen =
    after.keyboard !== null &&
    field !== null &&
    field.y >= (web?.y ?? 0) &&
    bottom(field) <= after.keyboard.y;
  tally.check(`${said}: the field can be seen, above the keyboard`, seen, [field, after.keyboard]);
  const panned = [numberAt(after.page, "visual", "top"), numberAt(after.page, "scrollY")];
  const still = panned.at(0) === 0 && panned.at(1) === numberAt(before, "scrollY");
  tally.check(`${said}: the page was not panned for it`, still, panned);
  return { before, after };
}

// A dialog keeps its size and stands in the middle of the room the keyboard leaves, by the
// page's own numbers: as far from the top of what can be seen as from its end.
function inTheMiddle(modal: Modal, typing: State, frame: Frame | null, under: Frame | null): void {
  const above = frame !== null && under !== null && bottom(frame) <= under.y;
  tally.check(`${modal.name}: ends above the keyboard and its bar`, above, [frame, under]);
  const [top, end] = ["top", "bottom"].map((edge) => numberAt(typing.page, "surface", edge));
  const room = numberAt(typing.page, "visual", "height");
  if ((end ?? 0) - (top ?? 0) > room - 16) {
    tally.note(`${modal.name}: taller than the room the keyboard leaves`, [top, end, room]);
    return;
  }
  const off = Math.abs((top ?? 0) - (room - (end ?? 0)));
  tally.check(`${modal.name}: stands in the middle of the room above it`, off <= 16, [
    top,
    end,
    room,
  ]);
}

// Where the modal stands on the screen beside what the phone puts under the page: the bar of
// the keyboard, the keyboard. A modal that stood on a page that was panned is a keyboard's
// height further up.
async function placed(safari: Safari, modal: Modal, typing: State, name: string): Promise<void> {
  const frame = await one(safari, surface);
  const under = (await one(safari, { type: "Toolbar" })) ?? typing.keyboard;
  const web = await one(safari, { type: "WebView" });
  say(`${name}, placed`, JSON.stringify({ frame, under, web }));
  const below = frame !== null && frame.y >= (web?.y ?? 0);
  tally.check(`${modal.name}: begins on the screen, under the phone's own bar`, below, [
    frame,
    web,
  ]);
  if (modal.stands === "middle") inTheMiddle(modal, typing, frame, under);
  else {
    const gap = frame === null || under === null ? Number.NaN : under.y - bottom(frame);
    const right = gap >= 0 && gap <= 60;
    tally.check(`${modal.name}: ends right above the keyboard's bar`, right, gap);
  }
  if (modal.footer) {
    const done = await ownButton(safari, "Done");
    const inside = frame !== null && done !== null && bottom(done) <= bottom(frame);
    tally.check(`${modal.name}: its footer is in it, on the screen`, inside, [done, frame]);
  }
  if (modal.stands !== "bottom" || frame === null || under === null) return;
  const own = await stripUnder(safari, name, frame, under);
  tally.check(`${modal.name}: goes on under its edge in its own color`, own);
}

// Without the keyboard a sheet ends where the page ends, and what is behind Safari's own
// bar is Safari's to paint: the sheet's open question SH3. It is said, and fails nothing.
async function behindTheBar(safari: Safari, modal: Modal, name: string): Promise<void> {
  const [frame, bar] = [await one(safari, surface), await one(safari, { label: "Address" })];
  if (modal.stands !== "bottom" || frame === null || bar === null) return;
  const own = await stripUnder(safari, name, frame, bar);
  tally.note(`${modal.name}: behind Safari's bar is ${own ? "" : "not "}its own color`);
}

// A dialog that is taller than the room it has scrolls as a whole, in its backdrop. A finger
// moved up on it has to bring more of it into sight. One that fits has nothing to scroll,
// and the numbers are only written down.
async function scrolledWhole(safari: Safari, modal: Modal): Promise<void> {
  const frame = await one(safari, surface);
  if (frame === null) return;
  // The finger starts on the dialog, above everything of the phone's own that lies over its
  // foot: the keyboard, its bar, and Safari's address, which takes a finger moved up from it
  // for a gesture of its own.
  const over = [
    await one(safari, { type: "Toolbar" }),
    await one(safari, { type: "Keyboard" }),
    await one(safari, { where: 'label == "Address"' }),
  ];
  const floor = Math.min(bottom(frame), ...over.map((it) => it?.y ?? bottom(frame)));
  const before = await safari.page(BACKDROP);
  const from = floor - 40;
  await safari.drag(frame.x + 60, from, Math.max(from - 160, frame.y + 20));
  await pause(1200);
  const after = await safari.page(BACKDROP);
  const seen = at(await safari.page(READ), "seen");
  say(
    `${modal.name}, more: a finger moved up on it`,
    JSON.stringify({ before, after, from, seen }),
  );
  const more = (numberAt(before, "content") ?? 0) > (numberAt(before, "room") ?? 0);
  const scrolled = (numberAt(after, "scrolled") ?? 0) > (numberAt(before, "scrolled") ?? 0);
  if (more) {
    tally.check(`${modal.name}, more: a finger scrolls it as a whole`, scrolled, [before, after]);
  } else {
    tally.note(`${modal.name}, more: its backdrop has nothing to scroll`, before);
  }
}

// With more in it than the room above the keyboard holds: the last field, which the modal
// has to scroll to by itself.
async function withMore(safari: Safari, modal: Modal, url: string): Promise<void> {
  await fresh(safari, url, true);
  await opened(safari, modal, `${slug(modal)}-4-more`);
  if (modal.stands === "middle") await scrolledWhole(safari, modal);
  const { after } = await typed(safari, modal, "Last", `${slug(modal)}-5-last`);
  if (modal.stands === "middle") {
    say(
      `${modal.name}, more: its backdrop with Last pressed`,
      JSON.stringify(await safari.page(BACKDROP)),
    );
  }
  const frame = await one(safari, surface);
  const web = await one(safari, { type: "WebView" });
  say(
    `${modal.name}, more, placed`,
    JSON.stringify({ frame, web, page: at(after.page, "surface") }),
  );
  if (modal.stands === "middle") return;
  const below = frame !== null && frame.y >= (web?.y ?? 0);
  tally.check(`${modal.name}, more: begins on the screen, under the phone's own bar`, below, [
    frame,
    web,
  ]);
}

/** One modal through all of it, with a notice of its own at the end. */
export async function inAModal(safari: Safari, modal: Modal, url: string): Promise<void> {
  const from = tally.said.length;
  await fresh(safari, url, false);
  const open = await opened(safari, modal, `${slug(modal)}-1-open`);
  focusAsItOpens(modal, open);
  await behindTheBar(safari, modal, `${slug(modal)}-1-open`);
  await dragged(safari, modal, "open");
  const { after } = await typed(safari, modal, "First", `${slug(modal)}-2-first`);
  await placed(safari, modal, after, `${slug(modal)}-2-first`);
  await dragged(safari, modal, "keyboard up");
  await state(safari, `${slug(modal)}-3-dragged`);
  await withMore(safari, modal, url);
  section(modal.name, from);
}
