import { describe, expect, it } from "vitest";
import { normalizeOptions } from "../collection/options.js";
import { settleText } from "./settle.js";

// What becomes of the text when the user is done with it: every cell of the table in the spec.

const { items } = normalizeOptions(
  [
    { value: "dk", label: "Denmark" },
    { value: "ci", label: "Côte d’Ivoire" },
    { value: "t1", label: "Twin" },
    { value: "t2", label: "twin" },
    { value: "off", label: "Closed", disabled: true },
  ],
  "Combobox",
);
const strict = { freeText: false, clearable: true };
const free = { freeText: true, clearable: true };
const kept = { freeText: false, clearable: false };

describe("settling the text of a combobox", () => {
  it.for([strict, free, kept])("changes nothing while the field shows its value: %o", (rules) => {
    expect(settleText("Denmark", "Denmark", items, rules)).toEqual({ to: "keep" });
    expect(settleText("", "", items, rules)).toEqual({ to: "keep" });
  });

  it.for([
    ["denmark", "dk"],
    ["  DENMARK ", "dk"],
    ["cote d’ivoire", "ci"],
  ] as const)("takes '%s' for the one option that is called so", ([text, value]) => {
    for (const rules of [strict, free]) {
      const settled = settleText(text, "", items, rules);
      expect(settled.to === "option" && settled.item.key).toBe(value);
    }
  });

  it("takes the label of the value it has in another case as that option again", () => {
    const settled = settleText("denmark", "Denmark", items, strict);
    expect(settled.to === "option" && settled.item.text).toBe("Denmark");
  });

  it.for(["", "   "])("empties a field that holds '%s' and may be emptied", (text) => {
    expect(settleText(text, "Denmark", items, strict)).toEqual({ to: "empty" });
    expect(settleText(text, "Denmark", items, free)).toEqual({ to: "empty" });
    expect(settleText(text, "Denmark", items, kept)).toEqual({ to: "restore" });
  });

  it.for([
    ["den", "no option"],
    ["twin", "two options"],
    ["closed", "only a disabled option"],
  ] as const)("puts the value back for '%s', which names %s", ([text]) => {
    expect(settleText(text, "Denmark", items, strict)).toEqual({ to: "restore" });
    expect(settleText(text, "", items, kept)).toEqual({ to: "restore" });
  });

  it.for([
    [" Paris ", "Paris"],
    ["twin", "twin"],
    ["closed", "closed"],
  ] as const)("takes '%s' as it stands where any text will do", ([text, value]) => {
    expect(settleText(text, "Denmark", items, free)).toEqual({ to: "text", text: value });
  });
});
