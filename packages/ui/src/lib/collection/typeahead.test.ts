import { describe, expect, it } from "vitest";
import { Typeahead, typesCharacter } from "./typeahead.js";

const names = ["Apple", "Apricot", "Banana", "Äpfel", "Blueberry", "Blåbær", "Cherry"];
const items = names.map((text) => ({ text, disabled: text === "Blueberry" }));

describe("jumping to an item by typing", () => {
  it("goes to the first item that starts with what was typed, from the active one onward", () => {
    const typed = new Typeahead();
    expect(typed.type("c", items, -1, 0)).toBe(6);
    expect(new Typeahead().type("b", items, 3, 0)).toBe(5);
  });

  it("wraps past the end", () => {
    expect(new Typeahead().type("a", items, 4, 0)).toBe(0);
  });

  it("ignores case and diacritics, in what is typed and in the item", () => {
    expect(new Typeahead().type("Å", items, 1, 0)).toBe(3);
    expect(new Typeahead().type("A", items, 2, 0)).toBe(3);
  });

  it("narrows with every character typed without a pause, staying on an item that still fits", () => {
    const typed = new Typeahead();
    expect(typed.type("a", items, -1, 0)).toBe(0);
    expect(typed.type("p", items, 0, 100)).toBe(0);
    expect(typed.type("r", items, 0, 200)).toBe(1);
  });

  it("starts over after half a second", () => {
    const typed = new Typeahead();
    expect(typed.type("a", items, -1, 0)).toBe(0);
    expect(typed.type("c", items, 0, 501)).toBe(6);
  });

  it("goes on to the next item for one character typed again and again", () => {
    const typed = new Typeahead();
    expect(typed.type("a", items, -1, 0)).toBe(0);
    expect(typed.type("a", items, 0, 100)).toBe(1);
    expect(typed.type("a", items, 1, 200)).toBe(3);
    expect(typed.type("a", items, 3, 300)).toBe(0);
  });

  it("skips a disabled item, and finds nothing where nothing fits", () => {
    const typed = new Typeahead();
    expect(typed.type("b", items, 2, 0)).toBe(5);
    expect(typed.type("l", items, 5, 100)).toBe(5);
    expect(typed.type("u", items, 5, 200)).toBe(-1);
    expect(new Typeahead().type("x", items, -1, 0)).toBe(-1);
    expect(new Typeahead().type("a", [], -1, 0)).toBe(-1);
  });
});

describe("what is being typed", () => {
  it("says that a search is being typed until the pause is over, or it is reset", () => {
    const typed = new Typeahead();
    expect(typed.typing(0)).toBe(false);
    typed.type("n", [{ text: "New York", disabled: false }], -1, 0);
    expect(typed.typing(400)).toBe(true);
    expect(typed.typing(501)).toBe(false);
    typed.type("n", [], -1, 600);
    typed.reset();
    expect(typed.typing(601)).toBe(false);
  });

  it("takes a space as part of the search", () => {
    const places = ["Newark", "New York", "New Zealand"].map((text) => ({ text, disabled: false }));
    const typed = new Typeahead();
    const steps = ["n", "e", "w", " ", "z"].map((character, index) =>
      typed.type(character, places, 0, index * 50),
    );
    expect(steps.at(-1)).toBe(2);
  });
});

describe("a key press that types a character", () => {
  it.for([
    [{ key: "a" }, true],
    [{ key: " " }, true],
    [{ key: "é" }, true],
    [{ key: "Enter" }, false],
    [{ key: "a", ctrlKey: true }, false],
    [{ key: "a", metaKey: true }, false],
    [{ key: "a", altKey: true }, false],
    [{ key: "a", isComposing: true }, false],
  ] as const)("%o: %s", ([init, types]) => {
    // Node has no keyboard events: the function reads these five and nothing else.
    const plain = { ctrlKey: false, metaKey: false, altKey: false, isComposing: false, ...init };
    expect(typesCharacter(plain as KeyboardEvent)).toBe(types);
  });
});
