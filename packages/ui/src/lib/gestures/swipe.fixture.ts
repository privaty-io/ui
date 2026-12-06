import { wait } from "../testing/stage.fixture.js";

// A drag as the swipe engine sees one, made of events the test dispatches: a mouse through
// pointer events, a finger through touch events. The test browsers have neither a real finger
// nor a way to move a pressed mouse step by step.

interface Point {
  x: number;
  y: number;
}

let from: Point = { x: 0, y: 0 };

// The engine takes the speed of a drag from the times of its events. A machine under load
// lets twelve milliseconds take a hundred, and a flick is none then. So the events carry a
// clock of the fixture's own, which goes on by what the fixture meant to wait.
let clock = 0;

function timed<Made extends Event>(event: Made): Made {
  Object.defineProperty(event, "timeStamp", { value: clock });
  return event;
}

async function pass(ms: number): Promise<void> {
  await wait(ms);
  clock += ms;
}

// The id of the fixture's mouse, which no real pointer has. A low number is the real mouse's now
// and then: Firefox numbers the mouse of each page as the pages come. A move of the real mouse
// is then a move of the pressed one to the engine, and what was pressed is dragged away.
const madeUp = 2 ** 30;

function pointer(type: string, at: Point): PointerEvent {
  return timed(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: madeUp,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      clientX: at.x,
      clientY: at.y,
    }),
  );
}

function middle(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** Presses the mouse on the middle of `target`. */
export function press(target: Element): void {
  from = middle(target);
  clock = performance.now();
  target.dispatchEvent(pointer("pointerdown", from));
}

/** Moves the pressed mouse to `dx`, `dy` from where it was pressed, in two steps. */
export async function dragBy(dx: number, dy: number): Promise<void> {
  window.dispatchEvent(pointer("pointermove", { x: from.x + dx / 2, y: from.y + dy / 2 }));
  await pass(12);
  window.dispatchEvent(pointer("pointermove", { x: from.x + dx, y: from.y + dy }));
}

/** Lets the mouse go, or loses it (`pointercancel`). */
export function release(type: "pointerup" | "pointercancel" = "pointerup"): void {
  window.dispatchEvent(pointer(type, from));
}

/** Long enough for a drag to count as having stopped before it is let go. */
export async function rest(): Promise<void> {
  await pass(160);
}

function touch(type: string, target: Element, points: Point[]): Event {
  const event = timed(new Event(type, { bubbles: true, cancelable: true }));
  const touches = points.map((point, identifier) => ({
    identifier,
    target,
    clientX: point.x,
    clientY: point.y,
  }));
  Object.defineProperty(event, "touches", { value: touches });
  target.dispatchEvent(event);
  return event;
}

/** Puts a finger on the middle of `target`. With `fingers: 2`, a second one beside it. */
export function touchDown(target: Element, fingers = 1): void {
  from = middle(target);
  clock = performance.now();
  const points = fingers === 1 ? [from] : [from, { x: from.x + 40, y: from.y }];
  touch("touchstart", target, points);
}

/** Moves the finger, in two steps. Resolves to whether the engine took the drag from the browser. */
export async function swipeBy(target: Element, dx: number, dy: number): Promise<boolean> {
  const first = touch("touchmove", target, [{ x: from.x + dx / 2, y: from.y + dy / 2 }]);
  await pass(12);
  touch("touchmove", target, [{ x: from.x + dx, y: from.y + dy }]);
  return first.defaultPrevented;
}

/** Lifts the finger, or loses it (`touchcancel`). */
export function touchUp(target: Element, type: "touchend" | "touchcancel" = "touchend"): void {
  touch(type, target, []);
}
