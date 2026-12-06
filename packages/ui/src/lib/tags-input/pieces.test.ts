import { describe, expect, it } from "vitest";
import { piecesOf, take, trimmed } from "./pieces.js";

// What becomes of text that is to be tags.

function upper(text: string): string | null {
  return text.includes("!") ? null : text.toUpperCase();
}

const rules = { normalize: trimmed, allowDuplicates: false, maxTags: undefined };

describe("splitting text into pieces", () => {
  it.for([
    ["a,b", ["a", "b"]],
    ["a, b ;c", ["a", " b ", "c"]],
    ["a\nb\r\nc\td", ["a", "b", "c", "d"]],
    ["a,,b,", ["a", "", "b", ""]],
    ["one piece", ["one piece"]],
    ["", [""]],
  ] as const)("splits '%s' on the separators, line breaks and tabs", ([text, pieces]) => {
    expect(piecesOf(text, [",", ";"])).toEqual(pieces);
  });

  it("splits on line breaks and tabs alone when there are no separators", () => {
    expect(piecesOf("a,b\tc", [])).toEqual(["a,b", "c"]);
    expect(piecesOf("a b", [" ", ""])).toEqual(["a", "b"]);
  });
});

describe("taking pieces as tags", () => {
  it("adds each in order, without the space around it, to a list of its own", () => {
    const current = ["x"];
    const taken = take(current, [" a ", "b"], rules);
    expect(taken).toEqual({ value: ["x", "a", "b"], added: ["a", "b"], refused: [] });
    expect(current).toEqual(["x"]);
  });

  it("neither adds nor refuses a piece of nothing but space", () => {
    expect(take(["x"], ["", "  ", "\u00A0"], rules)).toEqual({
      value: ["x"],
      added: [],
      refused: [],
    });
  });

  it("refuses what is in the list, and what an earlier piece put there", () => {
    const taken = take(["a"], ["a", "b", " b "], rules);
    expect(taken.added).toEqual(["b"]);
    expect(taken.refused).toEqual([
      { text: "a", reason: "duplicate" },
      { text: "b", reason: "duplicate" },
    ]);
    expect(take(["a"], ["a"], { ...rules, allowDuplicates: true }).value).toEqual(["a", "a"]);
  });

  it("refuses what would be more than the most it takes", () => {
    const taken = take(["a"], ["b", "c", "d"], { ...rules, maxTags: 2 });
    expect(taken.value).toEqual(["a", "b"]);
    expect(taken.refused).toEqual([
      { text: "c", reason: "limit" },
      { text: "d", reason: "limit" },
    ]);
  });

  it("adds what `normalize` makes of a piece, and refuses what it refuses", () => {
    const taken = take(["A"], [" a ", "b", " no! ", "#"], {
      ...rules,
      normalize: (text) => (text.trim() === "#" ? "" : upper(text.trim())),
    });
    expect(taken.added).toEqual(["B"]);
    expect(taken.refused).toEqual([
      { text: "a", reason: "duplicate" },
      { text: "no!", reason: "invalid" },
      { text: "#", reason: "invalid" },
    ]);
  });
});
