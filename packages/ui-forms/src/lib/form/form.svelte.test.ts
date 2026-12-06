import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { markersPage, piecesPage } from "./page.fixture.js";
import { backends, staged } from "./pieces.fixture.js";

afterEach(() => {
  cleanup();
});

describe.for(backends)("a Form on %s", (backend) => {
  it("is the controller's form, with what it was given and nothing of the backend's replaced", async () => {
    const { form } = staged(backend);
    const given = { class: "mine", "data-test": "host", action: "/elsewhere", method: "get" };
    const page = await piecesPage({ form, host: given });
    const { element } = page;
    expect([element.id, element.method, element.noValidate, element.dataset.ui]).toEqual([
      form.id,
      "post",
      true,
      "form",
    ]);
    expect([element.dataset.test, element.classList.contains("mine"), page.bound()]).toEqual([
      "host",
      true,
      form.id,
    ]);
    expect(element.getAttribute("action")).not.toBe("/elsewhere");
    expect([page.probe("inside"), page.probe("outside")]).toEqual([form.id, "none"]);
  });

  it("starts one attempt for a press, for Enter in a field and for submit(), and stays on the page", async () => {
    const prevented: boolean[] = [];
    const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
    const onsubmit = (event: SubmitEvent): void => {
      prevented.push(event.defaultPrevented);
    };
    const host = { resetOnSuccess: false, onsubmit };
    const page = await piecesPage({ form, host, submit: { enabledWhen: "always" } });
    const settle = async (count: number): Promise<void> => {
      await expect.poll(() => sent.length).toBe(count);
      release();
      await expect.poll(() => form.submitting).toBe(false);
    };
    await page.press(page.submit());
    await settle(1);
    page.input("Name").focus();
    await userEvent.keyboard("{Enter}");
    await settle(2);
    form.submit();
    await settle(3);
    expect(prevented).toEqual([true, true, true]);
  });
});

describe.for(backends)("the state of a Form on %s", (backend) => {
  it("says on its root what state it is in, and never that it is busy", async () => {
    const { form, sent, release } = staged(backend);
    const page = await piecesPage({ form, submit: { enabledWhen: "always" } });
    const state = (): string[] =>
      ["ready", "dirty", "submitting"].filter((name) => name in page.element.dataset);
    await expect.poll(state).toEqual(["ready"]);
    await page.enter("Name", "Ada");
    expect(state()).toEqual(["ready", "dirty"]);
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    expect(state()).toEqual(["ready", "dirty", "submitting"]);
    expect(page.element.getAttribute("aria-busy")).toBeNull();
    release();
    await expect.poll(state).toEqual(["ready"]);
  });

  it("ignores Enter and submit() while the gate of its submit button is closed", async () => {
    const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
    const heard: string[] = [];
    const onsubmit = (): void => {
      heard.push("submit");
    };
    const page = await piecesPage({ form, host: { onsubmit }, dated: true });
    await expect.poll(() => form.ready).toBe(true);
    page.input("Name").focus();
    await userEvent.keyboard("{Enter}");
    page.container.querySelector<HTMLElement>("[data-segment]")?.focus();
    await userEvent.keyboard("{Enter}");
    form.submit();
    // The gate opens with an edit, and what is sent then is the first thing that was.
    await page.enter("Name", "Grace");
    form.submit();
    await expect.poll(() => sent.length).toBe(1);
    expect([sent.at(0)?.name, heard]).toEqual(["Grace", ["submit"]]);
    release();
  });
});

describe("the marker policy of a Form", () => {
  it("holds for the fields inside, not beside it, and a group inside says its own", async () => {
    const { form } = staged("createForm");
    const page = await markersPage({ form, marker: "optional", required: [true, false] });
    expect(page.markers()).toEqual({
      field0: "",
      field1: "optional",
      grouped: "required",
      beside: "",
    });
  });

  it("is the policy around the form where the form says none", async () => {
    const { form } = staged("createForm");
    const page = await markersPage({ form, required: [true, false] });
    expect(page.markers()).toEqual({
      field0: "required",
      field1: "",
      grouped: "required",
      beside: "",
    });
  });

  it("marks the fewer of its fields with `auto`, and counts again when fields come and go", async () => {
    const { form } = staged("createForm");
    const page = await markersPage({ form, marker: "auto", required: [true, true, false] });
    const shown = (): string[] => {
      const { grouped: _grouped, beside: _beside, ...fields } = page.markers();
      return Object.values(fields);
    };
    // Three of four are required: the one that is not is marked.
    await expect.poll(shown).toEqual(["", "", "optional"]);
    await page.rerender({ required: [true, false, false, false, false] });
    await expect.poll(shown).toEqual(["required", "", "", "", ""]);
  });
});
