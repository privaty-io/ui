import { afterEach, describe, expect, it } from "vitest";
import { readDocument, type Named } from "./read-document.js";

// What the document holds for a form: the text a user typed before any script was there.

const names = new Map<string, Named>([
  ["name/f", { path: "name", kind: "string" }],
  ["n:age/f", { path: "age", kind: "number" }],
  ["n:height/f", { path: "height", kind: "number" }],
  ["b:paid/f", { path: "paid", kind: "boolean" }],
  ["b:gift/f", { path: "gift", kind: "boolean" }],
  ["b:gone/f", { path: "gone", kind: "boolean" }],
  ["tags[]/f", { path: "tags", kind: "string-list" }],
  ["n:seats[]/f", { path: "seats", kind: "number-list" }],
  ["city/f", { path: "city", kind: "string" }],
  ["plan/f", { path: "plan", kind: "string" }],
]);

function stage(): HTMLFormElement {
  document.body.innerHTML = `
    <form id="order">
      <input name="name/f" value="Ada" />
      <input name="n:age/f" value="36.5" />
      <input name="n:height/f" value="" />
      <input type="checkbox" name="b:paid/f" checked />
      <input type="checkbox" name="b:gift/f" />
      <input type="hidden" name="tags[]/f" value="a" />
      <input type="hidden" name="tags[]/f" value="b" />
      <input type="hidden" name="n:seats[]/f" value="4" />
      <input type="hidden" name="n:seats[]/f" value="12" />
    </form>
    <input name="city/f" form="order" value="London" />`;
  const form = document.querySelector("form");
  if (!form) throw new Error("no form");
  return form;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("what the document holds for a form", () => {
  it("is read back by kind, a control outside the form included, one that is not there left out", () => {
    expect(readDocument(stage(), names)).toEqual({
      name: "Ada",
      age: 36.5,
      height: null,
      paid: true,
      gift: false,
      tags: ["a", "b"],
      seats: [4, 12],
      city: "London",
    });
  });
});
