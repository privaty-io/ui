import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { segmentedPage, type Changed } from "../segments/segmented.fixture.js";
import { byId, nameOf, parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("DateInput", () => {
  it("is a group that its label names, around a spinbutton for each segment", async () => {
    const page = await segmentedPage({
      control: {
        id: "born",
        name: "born",
        description: "As in the passport.",
        error: "Too early.",
      },
      initial: "2026-03-07",
    });
    const group = page.group();
    expect([group.id, group.getAttribute("role"), nameOf(group)]).toEqual([
      "born",
      "group",
      "Born",
    ]);
    const described = group.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(described.map((id) => byId(id)?.textContent)).toEqual([
      "Too early.",
      "As in the passport.",
    ]);
    const [day, month, year] = page.segments();
    expect(page.segments().map((segment) => segment.getAttribute("role"))).toEqual(
      Array.from({ length: 3 }, () => "spinbutton"),
    );
    expect([
      day?.id,
      day?.getAttribute("aria-label"),
      day?.getAttribute("aria-labelledby"),
    ]).toEqual(["born-day", "Day", "born-day born-label"]);
    expect(byId(day?.getAttribute("aria-describedby"))?.textContent).toBe("Too early.");
    expect(month?.hasAttribute("aria-describedby")).toBe(false);
    expect(
      ["aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map((name) =>
        month?.getAttribute(name),
      ),
    ).toEqual(["1", "12", "3", "March"]);
    expect([day?.getAttribute("aria-valuemax"), year?.getAttribute("aria-valuenow")]).toEqual([
      "31",
      "2026",
    ]);
    // A number says itself too. VoiceOver reads a percentage of the range otherwise.
    expect([day, year].map((segment) => segment?.getAttribute("aria-valuetext"))).toEqual([
      day?.getAttribute("aria-valuenow"),
      "2026",
    ]);
    expect(day?.getAttribute("aria-invalid")).toBe("true");
    const literals = parts(page.container, "date-input.literal");
    expect(literals.map((literal) => literal.getAttribute("aria-hidden"))).toEqual([
      "true",
      "true",
    ]);
  });
});

describe("DateInput, its segments", () => {
  it("shows a placeholder in an empty segment, which says that it is empty", async () => {
    const page = await segmentedPage({ control: { "aria-label": "Born", label: undefined } });
    expect(page.shown()).toBe("dd/mm/yyyy");
    const day = page.segment("day");
    expect(["placeholder" in day.dataset, day.getAttribute("aria-valuetext")]).toEqual([
      true,
      "Empty",
    ]);
    expect([day.hasAttribute("aria-valuenow"), day.getAttribute("aria-label")]).toEqual([
      false,
      "Day, Born",
    ]);
    expect(day.getAttribute("inputmode")).toBe("numeric");
    expect(["filled" in page.root().dataset, "incomplete" in page.root().dataset]).toEqual([
      false,
      false,
    ]);
  });

  it.for([
    ["da", "dd.mm.yyyy"],
    ["en-US", "mm/dd/yyyy"],
    ["de", "dd.mm.yyyy"],
    ["sv", "yyyy-mm-dd"],
    ["ja", "yyyy/mm/dd"],
  ] as const)("orders its segments as %s writes a date", async ([locale, shown]) => {
    const page = await segmentedPage({ locale });
    expect(page.shown()).toBe(shown);
  });
});

describe("DateInput, focus", () => {
  it("is one tab stop, on the segment that was used last", async () => {
    const page = await segmentedPage({ initial: "2026-03-07" });
    const stops = (): string[] =>
      page.segments().map((segment) => segment.getAttribute("tabindex") ?? "");
    expect(stops()).toEqual(["0", "-1", "-1"]);
    await page.type("{ArrowRight}");
    expect([page.focused(), stops()]).toEqual(["month", ["-1", "0", "-1"]]);
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe("After");
    await userEvent.tab({ shift: true });
    expect(page.focused()).toBe("month");
    const clear = page.root().querySelector('[data-ui="date-input.clear"]');
    expect(clear?.getAttribute("tabindex")).toBe("-1");
    expect(page.segment("day").getAttribute("aria-keyshortcuts")).toBe("Backspace Delete");
  });

  it("goes to the first empty segment for a press beside them, or on the label", async () => {
    const page = await segmentedPage();
    await page.type("07");
    expect(page.focused()).toBe("month");
    await userEvent.tab();
    // The end of the group, past its last segment.
    const box = page.group().getBoundingClientRect();
    await userEvent.click(page.group(), { position: { x: box.width - 4, y: box.height / 2 } });
    expect(page.focused()).toBe("month");
    await userEvent.tab();
    await userEvent.click(page.root().querySelector("label") as HTMLElement);
    expect(page.focused()).toBe("month");
  });

  it("keeps its floating label up, over the placeholders", async () => {
    const page = await segmentedPage({ control: { labelPlacement: "floating" } });
    expect("floated" in page.root().dataset).toBe(true);
  });
});

describe("DateInput, its states", () => {
  it("takes no focus and no text while disabled", async () => {
    const page = await segmentedPage({
      control: { disabled: true, name: "born" },
      initial: "2026-03-07",
    });
    const day = page.segment("day");
    expect([day.hasAttribute("tabindex"), day.isContentEditable]).toEqual([false, false]);
    expect(day.getAttribute("aria-disabled")).toBe("true");
    expect(page.root().querySelector<HTMLInputElement>('input[type="hidden"]')?.disabled).toBe(
      true,
    );
    expect(page.root().querySelector('[data-ui="date-input.clear"]')).toBeNull();
  });

  it("can be moved through and copied, and not changed, while read-only", async () => {
    const page = await segmentedPage({ control: { readonly: true }, initial: "2026-03-07" });
    await page.type("{ArrowUp}1{Backspace}{Delete}{ArrowRight}");
    page.paste("2027-01-15");
    expect([page.value(), page.shown(), page.focused()]).toEqual([
      "2026-03-07",
      "07/03/2026",
      "month",
    ]);
    expect(page.copy()).toBe("07/03/2026");
    expect(page.segment("day").getAttribute("aria-readonly")).toBe("true");
    expect(page.root().querySelector('[data-ui="date-input.clear"]')).toBeNull();
  });

  it("clears with its button, which says so and keeps the focus in the box", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await segmentedPage({ control: { onvaluecommit }, initial: "2026-03-07" });
    await page.type("{ArrowRight}");
    await userEvent.click(page.root().querySelector('[data-ui="date-input.clear"]') as HTMLElement);
    expect([page.value(), page.shown(), page.focused()]).toEqual([null, "dd/mm/yyyy", "day"]);
    expect(onvaluecommit.mock.calls).toEqual([[null, { incomplete: false, unavailable: false }]]);
    expect(page.root().querySelector('[data-ui="date-input.clear"]')).toBeNull();
    const required = await segmentedPage({ control: { required: true }, initial: "2026-03-07" });
    expect(required.root().querySelector('[data-ui="date-input.clear"]')).toBeNull();
    expect(required.segment("day").getAttribute("aria-required")).toBe("true");
    expect(required.segment("day").hasAttribute("aria-keyshortcuts")).toBe(false);
  });
});
