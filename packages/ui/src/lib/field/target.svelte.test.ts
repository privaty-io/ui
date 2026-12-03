import { afterEach, describe, expect, it } from "vitest";
import { checkedEarly, textTypedEarly } from "./target.js";

// A page that hydrates is checked against the playground. Here: what is read from the markup a
// server left, which is all the component has to go by.

function serverMarkup(html: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("the text typed into a server-rendered field", () => {
  it("is what the user put there, and nothing while the input holds what the server sent", () => {
    const host = serverMarkup('<div data-field="s1"><input id="s1" value="From the server"></div>');
    expect(textTypedEarly("s1", "s1")).toBeUndefined();
    host.querySelector("input")!.value = "Typed early";
    expect(textTypedEarly("s1", "s1")).toBe("Typed early");
    host.querySelector("input")!.value = "";
    expect(textTypedEarly("s1", "s1")).toBe("");
  });

  it("is found by the consumer's id inside the instance's own root", () => {
    const host = serverMarkup(
      '<input id="email" value="Outside"><div data-field="s2"><textarea id="email">Inside</textarea></div>',
    );
    host.querySelector("input")!.value = "Typed outside";
    expect(textTypedEarly("s2", "email")).toBeUndefined();
    host.querySelector("textarea")!.value = "Typed inside";
    expect(textTypedEarly("s2", "email")).toBe("Typed inside");
  });

  it("does not take the browser's own reading of line breaks for typing", () => {
    const host = document.createElement("div");
    document.body.append(host);
    // As a parser meets it: a text area whose text came with carriage returns.
    host.setHTMLUnsafe('<div data-field="s4"><textarea id="s4">one\r\ntwo</textarea></div>');
    expect(host.querySelector("textarea")!.value).toBe("one\ntwo");
    expect(textTypedEarly("s4", "s4")).toBeUndefined();
  });

  it("is undefined where the server rendered no such field, or no text control in it", () => {
    serverMarkup('<div data-field="s3"><button id="s3">Not text</button></div>');
    expect(textTypedEarly("s3", "s3")).toBeUndefined();
    expect(textTypedEarly("s3", "missing")).toBeUndefined();
    expect(textTypedEarly("c9", "c9")).toBeUndefined();
  });
});

describe("the state a server-rendered checkbox or radio was left in", () => {
  it("is what the user left it in, and nothing while it is as the server sent it", () => {
    const host = serverMarkup(
      '<div data-field="c1"><input type="checkbox" id="c1" checked><input type="radio" id="c1-0"></div>',
    );
    const [box, radio] = host.querySelectorAll("input");
    expect(checkedEarly("c1", "c1")).toBeUndefined();
    expect(checkedEarly("c1", "c1-0")).toBeUndefined();
    box.checked = false;
    radio.checked = true;
    expect(checkedEarly("c1", "c1")).toBe(false);
    expect(checkedEarly("c1", "c1-0")).toBe(true);
    box.checked = true;
    expect(checkedEarly("c1", "c1")).toBeUndefined();
  });

  it("is found by the consumer's id inside the instance's own root", () => {
    const host = serverMarkup(
      '<input type="checkbox" id="agree"><div data-field="c2"><input type="checkbox" id="agree"></div>',
    );
    host.querySelector("input")!.checked = true;
    expect(checkedEarly("c2", "agree")).toBeUndefined();
  });

  it("is undefined where the server rendered no such input", () => {
    serverMarkup('<div data-field="c3"><div id="c3" role="group"></div></div>');
    expect(checkedEarly("c3", "c3")).toBeUndefined();
    expect(checkedEarly("c3", "c3-0")).toBeUndefined();
    expect(checkedEarly("c9", "c9")).toBeUndefined();
  });
});
