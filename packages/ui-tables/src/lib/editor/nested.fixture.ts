import type { TableProps } from "../table/types.js";

// A table whose rows have a table of their own in their detail, both of them edited.

export interface Piece {
  id: number;
  name: string;
}

export interface Whole {
  id: number;
  name: string;
  pieces: Piece[];
}

export const wholes: Whole[] = [
  { id: 1, name: "Anvil", pieces: [{ id: 10, name: "Horn" }] },
  { id: 2, name: "Bellows", pieces: [{ id: 20, name: "Nozzle" }] },
];

export type WholeSaved = NonNullable<TableProps<Whole>["onupdate"]>;
export type PieceSaved = NonNullable<TableProps<Piece>["onupdate"]>;

export interface NestedPage {
  onwhole: WholeSaved;
  onpiece: PieceSaved;
}
