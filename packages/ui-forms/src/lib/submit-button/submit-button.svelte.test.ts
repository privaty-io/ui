import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { piecesPage, silence, text } from "../form/page.fixture.js";
import { backends, staged } from "../form/pieces.fixture.js";
import type { SubmitButtonEnabledWhen } from "./types.js";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

// What the gate says for a form that is untouched and refused by its rules, edited and still
// refused, edited and accepted, and untouched and accepted.
const gates: { when: SubmitButtonEnabledWhen; open: boolean[] }[] = [
  { when: "dirty-and-valid", open: [false, false, true, false] },
  { when: "valid", open: [false, false, true, true] },
  { when: "always", open: [true, true, true, true] },
];

describe.for(backends)("a SubmitButton on %s", (backend) => {
  it("is a primary Button of its form, with the label of the config or one of its own", async () => {
    const { form } = staged(backend);
    const config = { labels: { submitButton: { label: "Send" } } };
    const page = await piecesPage({ form, config, submit: { "data-test": "go", size: "sm" } });
    const button = page.submit();
    expect([button?.type, button?.getAttribute("form"), button?.dataset.test]).toEqual([
      "submit",
      form.id,
      "go",
    ]);
    expect([button?.dataset.variant, button?.dataset.size]).toEqual(["primary", "sm"]);
    const label = (): string | undefined =>
      button?.querySelector('[data-ui="button.label"]')?.textContent.trim();
    expect(label()).toBe("Send");
    await page.rerender({ submit: { children: text("Save member"), variant: "secondary" } });
    expect([label(), button?.dataset.variant]).toEqual(["Save member", "secondary"]);
  });

  it.for(gates)("is on with enabledWhen $when exactly while its gate is open", async (gate) => {
    const { form } = staged(backend, { ruled: true });
    const page = await piecesPage({ form, submit: { enabledWhen: gate.when } });
    const seen: boolean[] = [];
    const settled = async (at: number): Promise<void> => {
      await expect.poll(() => page.on().at(0)).toBe(gate.open.at(at));
      seen.push(page.on().at(0) === true);
    };
    await expect.poll(() => form.ready).toBe(true);
    await settled(0);
    await page.enter("Email", "ada@example.com");
    await settled(1);
    await page.enter("Name", "Ada");
    await settled(2);
    form.reset({ name: "Ada" });
    await settled(3);
    expect(seen).toEqual(gate.open);
  });
});

describe.for(backends)("a SubmitButton on %s and a submission", (backend) => {
  it("stays on after the server refused what it was sent", async () => {
    const { form, sent, next, release } = staged(backend, { ruled: true });
    next.refuse = { name: "This name is taken." };
    const page = await piecesPage({ form });
    await page.enter("Name", "Ada");
    await expect.poll(() => page.on().at(0)).toBe(true);
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    release();
    await expect.poll(() => form.submitting).toBe(false);
    expect([form.errors("name"), page.on().at(0)]).toEqual([["This name is taken."], true]);
  });

  it("is busy and takes focus while its form submits, and a second press sends nothing", async () => {
    const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
    const page = await piecesPage({ form, submit: { enabledWhen: "always" } });
    const button = page.submit();
    await page.press(button);
    await expect.poll(() => sent.length).toBe(1);
    await expect.poll(() => button?.getAttribute("aria-disabled")).toBe("true");
    expect([button?.disabled, button !== null && "loading" in button.dataset]).toEqual([
      false,
      true,
    ]);
    button?.focus();
    expect(document.activeElement).toBe(button);
    await userEvent.click(button as HTMLElement, { force: true });
    form.submit();
    release();
    await expect.poll(() => form.submitting).toBe(false);
    expect(sent.length).toBe(1);
  });
});

describe.for(backends)(
  "a SubmitButton on %s, beside its form and with props of its own",
  (backend) => {
    it("submits its form from beside the form's element, and Enter in a field goes by it", async () => {
      const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
      const page = await piecesPage({ form, outside: true, submit: { enabledWhen: "always" } });
      const settle = async (count: number): Promise<void> => {
        await expect.poll(() => sent.length).toBe(count);
        release();
        await expect.poll(() => form.submitting).toBe(false);
      };
      expect(page.element.contains(page.submit())).toBe(false);
      await page.press(page.submit());
      await settle(1);
      // Its own `disabled` closes the gate: Enter finds a default button that is off.
      await page.rerender({ submit: { enabledWhen: "always", disabled: true } });
      expect(page.on().at(0)).toBe(false);
      page.input("Name").focus();
      await userEvent.keyboard("{Enter}");
      await page.rerender({ submit: { enabledWhen: "always" } });
      await userEvent.keyboard("{Enter}");
      await settle(2);
    });

    it("is busy for its own `loading` as well, and takes no press then", async () => {
      const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
      const page = await piecesPage({ form, submit: { enabledWhen: "always", loading: true } });
      const button = page.submit() as HTMLElement;
      await expect.poll(() => button.getAttribute("aria-disabled")).toBe("true");
      await userEvent.click(button, { force: true });
      await page.rerender({ submit: { enabledWhen: "always" } });
      await expect.poll(() => button.getAttribute("aria-disabled")).toBeNull();
      await page.press(button);
      await expect.poll(() => sent.length).toBe(1);
      release();
      await expect.poll(() => form.submitting).toBe(false);
      expect(sent.length).toBe(1);
    });
  },
);

describe("a SubmitButton without a form", () => {
  it("is off, and says so in development, where nothing gives it one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const page = await piecesPage({ form, outside: "lost", reset: false, error: false });
    expect(page.on().at(0)).toBe(false);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("SubmitButton: no form"),
    ]);
  });

  it("is off without a word for a form that is not there yet, and works once it is", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form, sent, release } = staged("createForm", { initial: { name: "Ada" } });
    const page = await piecesPage({ form, outside: null, submit: { enabledWhen: "always" } });
    expect([page.on(), page.alert(), warn.mock.calls]).toEqual([[false, false], null, []]);
    await page.rerender({ outside: true });
    await expect.poll(() => page.on().at(0)).toBe(true);
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    release();
  });
});
