import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import {
  deletes,
  focused,
  part,
  parts,
  pointerAway,
  question,
  show,
  silence,
} from "../testing/page.fixture.js";
import { people, type Deleted, type Person } from "./table.fixture.js";

const press = async (index: number): Promise<void> => {
  await userEvent.click(deletes().at(index) ?? document.body);
};
const within = (name: string): HTMLElement => {
  const found = question()?.querySelector<HTMLElement>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`no ${name} in the question`);
  return found;
};
const confirm = (): HTMLElement => within("confirm-dialog.confirm");
const said = (): string => question()?.textContent.replaceAll(/\s+/gu, " ").trim() ?? "";
const busy = (element: HTMLElement | undefined): boolean =>
  element?.getAttribute("aria-busy") === "true";

/** An `ondelete` whose promise the test settles. */
function held(): {
  ondelete: ReturnType<typeof vi.fn<Deleted>>;
  done: () => void;
  fail: () => void;
} {
  const gate = Promise.withResolvers<void>();
  return {
    ondelete: vi.fn<Deleted>(() => gate.promise),
    done: gate.resolve,
    fail: () => {
      gate.reject(new Error("refused"));
    },
  };
}

const naming = (row: Person): { title: string; description: string } => ({
  title: `Delete ${row.name}?`,
  description: `${row.name} is gone for good.`,
});

// The pointer is left over the action a test pressed, and the next test's table has an action
// in that place: its tooltip opens over the action of the row above.
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await pointerAway();
});

describe("a press on Delete", () => {
  it("asks first, in the table's words, and warns of nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const ondelete = vi.fn<Deleted>();
    await show({ ondelete });
    expect(question()).toBeNull();
    await press(1);
    expect([said(), question()?.dataset.tone, question()?.getAttribute("role")]).toEqual([
      "Delete this row? This cannot be undone. Cancel Delete",
      "critical",
      "alertdialog",
    ]);
    expect([ondelete.mock.calls, warn.mock.calls]).toEqual([[], []]);
  });

  it("deletes nothing when the question is cancelled, and the action has the focus back", async () => {
    const ondelete = vi.fn<Deleted>();
    await show({ ondelete });
    await press(1);
    await userEvent.click(within("confirm-dialog.cancel"));
    await expect.poll(question).toBeNull();
    expect([ondelete.mock.calls, document.activeElement === deletes().at(1)]).toEqual([[], true]);
  });

  it("calls `ondelete` with the row when it is confirmed, and removes no row itself", async () => {
    const ondelete = vi.fn<Deleted>();
    await show({ ondelete });
    await press(2);
    await userEvent.click(confirm());
    await expect.poll(question).toBeNull();
    expect([ondelete.mock.calls, parts("table.row").length]).toEqual([[[people.at(2)]], 3]);
  });

  it("keeps the question open and busy until the promise settles", async () => {
    const { ondelete, done } = held();
    await show({ ondelete });
    await press(0);
    await userEvent.click(confirm());
    expect([
      busy(confirm()),
      busy(deletes().at(0)),
      "loading" in (question()?.dataset ?? {}),
    ]).toEqual([true, true, true]);
    await userEvent.keyboard("{Escape}");
    expect(question()).not.toBeNull();
    done();
    await expect.poll(question).toBeNull();
    expect(busy(deletes().at(0))).toBe(false);
  });
});

describe("the question before a delete", () => {
  it("takes its words from an object, for every row", async () => {
    const confirmDelete = { title: "Remove them?", confirmLabel: "Remove" };
    await show({ ondelete: vi.fn<Deleted>(), confirmDelete });
    await press(0);
    expect(said()).toBe("Remove them? This cannot be undone. Cancel Remove");
  });

  it("takes them from a function of the row, so it can name what is deleted", async () => {
    await show({ ondelete: vi.fn<Deleted>(), confirmDelete: naming });
    await press(2);
    expect(said()).toBe("Delete Cy? Cy is gone for good. Cancel Delete");
    await userEvent.click(within("confirm-dialog.cancel"));
    await press(0);
    expect(said()).toBe("Delete Ada? Ada is gone for good. Cancel Delete");
  });

  it("asks for a phrase to be typed where it is given one", async () => {
    const ondelete = vi.fn<Deleted>();
    await show({ ondelete, confirmDelete: (row) => ({ confirmPhrase: row.name }) });
    await press(1);
    const field = question()?.querySelector("input");
    expect(confirm().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(confirm(), { force: true });
    await userEvent.fill(field ?? document.body, "Bo");
    expect([ondelete.mock.calls, confirm().getAttribute("aria-disabled")]).toEqual([[], null]);
    await userEvent.click(confirm());
    await expect.poll(question).toBeNull();
    expect(ondelete.mock.calls).toEqual([[people.at(1)]]);
  });

  it("asks for none where the phrase is empty", async () => {
    await show({ ondelete: vi.fn<Deleted>(), confirmDelete: { confirmPhrase: "" } });
    await press(0);
    expect([question()?.querySelector("input"), confirm().getAttribute("aria-disabled")]).toEqual([
      null,
      null,
    ]);
  });
});

describe("a delete that is not asked about", () => {
  it("calls `ondelete` at once, and the action is busy until the promise settles", async () => {
    const { ondelete, done } = held();
    await show({ ondelete, confirmDelete: false });
    await press(1);
    expect([question(), ondelete.mock.calls, deletes().map((button) => busy(button))]).toEqual([
      null,
      [[people.at(1)]],
      [false, true, false],
    ]);
    // A second press while the first is on its way is ignored.
    await userEvent.click(deletes().at(1) ?? document.body, { force: true });
    expect(ondelete).toHaveBeenCalledOnce();
    done();
    await expect.poll(() => busy(deletes().at(1))).toBe(false);
  });

  it("leaves a failure to the page: the action is no longer busy, and nothing is caught", async () => {
    const seen = vi.fn<(event: PromiseRejectionEvent) => void>((event) => {
      event.preventDefault();
    });
    window.addEventListener("unhandledrejection", seen);
    const { ondelete, fail } = held();
    await show({ ondelete, confirmDelete: false });
    await press(0);
    fail();
    await expect.poll(() => seen.mock.calls.length).toBe(1);
    window.removeEventListener("unhandledrejection", seen);
    expect([busy(deletes().at(0)), parts("table.row").length]).toEqual([false, 3]);
  });
});

describe("the focus, when the row is gone", () => {
  it("is on the table's scroller after a confirmed delete that took the row away", async () => {
    const [ada, bo, cy] = people;
    const rows = [ada, bo, cy].filter((row) => row !== undefined);
    const page = await show({ rows });
    const ondelete = vi.fn<Deleted>(async (row) => {
      await page.rerender({ rows: rows.filter((other) => other !== row) });
    });
    await page.rerender({ ondelete });
    await press(1);
    await userEvent.click(confirm());
    await expect.poll(question).toBeNull();
    await expect.poll(focused).toBe("table.scroll");
    expect(parts("table.row")).toHaveLength(2);
  });

  it("is there too when a row leaves with the focus in it, and the scroller is no tab stop for it", async () => {
    const page = await show({ ondelete: vi.fn<Deleted>(), confirmDelete: false });
    deletes().at(2)?.focus();
    await page.rerender({ rows: people.slice(0, 2) });
    await expect.poll(focused).toBe("table.scroll");
    const scroller = document.activeElement;
    expect(scroller?.getAttribute("tabindex")).toBe("-1");
    deletes().at(0)?.focus();
    await expect.poll(() => scroller?.hasAttribute("tabindex")).toBe(false);
  });

  it("stays there while the scroller writes its attributes again", async () => {
    const page = await show({ ondelete: vi.fn<Deleted>(), confirmDelete: false });
    deletes().at(2)?.focus();
    await page.rerender({ rows: people.slice(0, 2) });
    await expect.poll(focused).toBe("table.scroll");
    // A new name reaches the scroller as an attribute, as a new measure of its edges does.
    await page.rerender({ "aria-label": "Fewer people" });
    expect([part("table.scroll").getAttribute("aria-label"), focused()]).toEqual([
      "Fewer people",
      "table.scroll",
    ]);
  });

  it("stays where it is when the row that leaves did not hold it", async () => {
    const page = await show({ ondelete: vi.fn<Deleted>(), confirmDelete: false });
    deletes().at(0)?.focus();
    await page.rerender({ rows: people.slice(0, 2) });
    expect(document.activeElement === deletes().at(0)).toBe(true);
  });
});
