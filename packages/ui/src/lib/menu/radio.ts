import { getContext, setContext } from "svelte";
import type { Key } from "../types.js";

// What a `MenuRadioGroup` hands the radio items in it.

export interface RadioChoice {
  value: () => Key | null;
  /** The user chose an item. */
  choose: (value: Key) => void;
}

const key = Symbol("menu radio group");

export function setRadioChoice(choice: RadioChoice): void {
  setContext(key, choice);
}

export function useRadioChoice(): RadioChoice | undefined {
  return getContext<RadioChoice | undefined>(key);
}
