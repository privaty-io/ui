import { getContext, setContext } from "svelte";

// A tag that stands in the box of a control: `MultiSelect`, `TagsInput`. The control owns the
// keyboard for its tags, so their remove buttons are no tab stops.

const key = Symbol("privaty.ui.tags-in-control");

/** Called by a control while it initializes: the tags it renders are its own. */
export function tagsInControl(): void {
  setContext(key, true);
}

/** Whether the tag being initialized stands in the box of a control. */
export function inControl(): boolean {
  return getContext<boolean | undefined>(key) === true;
}
