import { afterEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import ByHand from "./by-hand.fixture.svelte";
import { codeInput } from "./code-input.fixture.js";
import { journey } from "./journey.fixture.js";
import { backends, made, type Backend } from "./sheet.fixture.js";

afterEach(() => {
  cleanup();
});

describe.for(backends)("%s, a control of the project's own", (backend) => {
  it.for([false, true])("is wired by spread as one of core's is, outside: %s", async (outside) => {
    expect(await journey(backend, codeInput, outside)).toEqual(codeInput.third);
  });
});

async function byHand(backend: Backend, attached: boolean) {
  const stage = made(backend, codeInput);
  const screen = await render(ByHand, { form: stage.form, attached });
  const input = screen.container.querySelector('[data-test="code"]') as HTMLInputElement;
  const save = screen.container.querySelector('button[type="submit"]') as HTMLButtonElement;
  return {
    ...stage,
    input,
    save,
    error: () => screen.container.querySelector('[data-ui="field.error"]')?.textContent.trim(),
    async refuse(): Promise<void> {
      await userEvent.fill(input, "Grace");
      save.focus();
      await userEvent.click(save);
    },
  };
}

describe.for(backends)("%s, a field wired by hand", (backend) => {
  it("shows its value, reports the user's, and shows what the rules find", async () => {
    const page = await byHand(backend, false);
    expect([page.input.value, page.input.form?.id]).toEqual(["Ada", page.form.id]);
    await userEvent.fill(page.input, "Grace");
    expect([page.form.value("text"), page.form.dirty]).toEqual(["Grace", true]);
    page.save.focus();
    await expect.poll(() => page.error()).toBe("text is refused");
    expect(page.form.touched("text")).toBe(true);
  });

  it("is sent with the form", async () => {
    const page = await byHand(backend, false);
    await userEvent.fill(page.input, "Edsger");
    await userEvent.click(page.save);
    await expect.poll(() => page.sent.map((sent) => sent.text)).toEqual(["Edsger"]);
    page.release();
    await expect.poll(() => page.input.value).toBe("Ada");
  });

  it("takes no focus for a refused submit until it is given the attachment", async () => {
    const page = await byHand(backend, false);
    await page.refuse();
    await expect.poll(() => page.error()).toBe("text is refused");
    expect(document.activeElement).toBe(page.save);
    cleanup();
    const told = await byHand(backend, true);
    await told.refuse();
    await expect.poll(() => document.activeElement).toBe(told.input);
  });
});
