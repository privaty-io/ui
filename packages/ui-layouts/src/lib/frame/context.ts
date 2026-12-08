import { getContext, setContext } from "svelte";

// What a scaffold asks the frame around it: the id its main area has. The skip link is written
// before any scaffold exists, so the two agree on an id and neither asks the other.

const key = Symbol("@privaty/ui-layouts.frame");

export interface FrameContext {
  readonly mainId: string;
}

export function setFrameContext(context: FrameContext): void {
  setContext(key, context);
}

/**
 * The id of the main area where a component stands: the frame's, and `main` without a frame,
 * which is where core's `SkipLink` points by itself. Call it while a component initializes,
 * and what it returns where the id is used.
 */
export function useMainId(): () => string {
  const frame = getContext<FrameContext | undefined>(key);
  return () => frame?.mainId ?? "main";
}
