import { afterEach, describe, expect, it } from "vitest";
import { segmentedPage } from "../segments/segmented.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(pointerAway);

describe("DateInput, in a form", () => {
  it("submits the date, and nothing for one that is not complete", async () => {
    const page = await segmentedPage({ control: { name: "born" }, form: true });
    await page.type("0703");
    await page.press("submit");
    expect(page.submitted()).toBe('[["born",""]]');
    await page.type("2026", "year");
    await page.press("submit");
    expect(page.submitted()).toBe('[["born","2026-03-07"]]');
  });

  it("submits its form with Enter, with what was typed up to then", async () => {
    const page = await segmentedPage({ control: { name: "born" }, form: true });
    await page.type("070326{Enter}");
    expect(page.submitted()).toBe('[["born","2026-03-07"]]');
  });

  it("submits nothing with Enter while the form's submit button is disabled", async () => {
    const page = await segmentedPage({ control: { name: "born" }, form: true, gated: true });
    await page.type("070326{Enter}");
    expect([page.value(), page.submitted()]).toEqual(["2026-03-07", ""]);
  });

  it("returns to where it started when the form is reset, leftovers and all", async () => {
    const page = await segmentedPage({ control: { name: "born" }, form: true });
    await page.type("07");
    await page.press("reset");
    await expect.poll(page.shown).toBe("dd/mm/yyyy");
    const kept = await segmentedPage({
      control: { name: "born", defaultValue: "1990-05-17" },
      initial: "2026-03-07",
      form: true,
    });
    await kept.type("{Delete}");
    await kept.press("reset");
    await expect.poll(kept.value).toBe("1990-05-17");
    expect(kept.shown()).toBe("17/05/1990");
  });
});

describe("DateInput, a value from outside", () => {
  it("takes the place of what was typed", async () => {
    const page = await segmentedPage();
    await page.type("0703");
    page.set("2027-01-15");
    await expect.poll(page.shown).toBe("15/01/2027");
    page.set(null);
    await expect.poll(page.shown).toBe("dd/mm/yyyy");
    expect("incomplete" in page.root().dataset).toBe(false);
  });
});

describe("DateInput, outside its form", () => {
  it("belongs to the form its `form` names: Enter submits it, and a reset reaches it", async () => {
    const page = await segmentedPage({
      control: { name: "born", form: "owner" },
      initial: "2026-03-07",
      form: "outside",
    });
    await page.type("{ArrowUp}{Enter}", "year");
    expect(page.submitted()).toBe('[["born","2027-03-07"]]');
    await page.press("reset");
    await expect.poll(page.value).toBe("2026-03-07");
  });
});
