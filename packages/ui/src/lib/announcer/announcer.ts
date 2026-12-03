import { exemptAttribute } from "../layers/modality.js";
import { BROWSER } from "esm-env";

// The live regions behind every "announced" statement. A region is only reliable when it is in
// the page before its text changes, so there are two that live as long as the page does, and no
// component renders a live region of its own.

export type Politeness = "polite" | "assertive";

export interface AnnounceOptions {
  /** `assertive` interrupts, and is for failures the user has to act on. Default `polite`. */
  politeness?: Politeness;
}

interface Regions {
  polite: HTMLElement;
  assertive: HTMLElement;
  createdAt: number;
}

/** How long a region has to exist before a message put into it is announced reliably. */
const settleTime = 150;
/** How long a message stays, so someone browsing the page later does not find stale text. */
const messageLifetime = 7000;

const hidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;" +
  "clip-path:inset(50%);white-space:nowrap";

let regions: Regions | undefined;
let settled = false;

function createRegion(politeness: Politeness): HTMLElement {
  const region = document.createElement("div");
  region.dataset.ui = `announcer.${politeness}`;
  // What is said has to be heard over a modal as well.
  region.setAttribute(exemptAttribute, "");
  region.setAttribute("role", politeness === "assertive" ? "alert" : "status");
  region.setAttribute("aria-live", politeness);
  // Each message is an element of its own, and only the one added is read.
  region.setAttribute("aria-atomic", "false");
  region.setAttribute("aria-relevant", "additions");
  region.style.cssText = hidden;
  return region;
}

function ensureRegions(): Regions {
  if (regions) return regions;
  const created: Regions = {
    polite: createRegion("polite"),
    assertive: createRegion("assertive"),
    createdAt: performance.now(),
  };
  document.body.append(created.polite, created.assertive);
  // Everything that renders in the same pass as the first component is the page as it loaded.
  setTimeout(() => {
    settled = true;
  }, 0);
  regions = created;
  return created;
}

/**
 * For the library's components: called when one initializes, so the regions exist long before
 * any message. Does nothing on the server.
 */
export function prepareAnnouncer(): void {
  if (BROWSER) ensureRegions();
}

/**
 * Whether the page's first render is over. A component that announces itself when it appears
 * (an alert) stays quiet before that: what is there when the page loads is read where it stands.
 */
export function pageHasSettled(): boolean {
  return settled;
}

/**
 * Has a screen reader say `message` without moving focus. Does nothing on the server.
 *
 * The same message sent twice is announced twice.
 */
export function announce(message: string, options: AnnounceOptions = {}): void {
  if (!BROWSER || message.trim() === "") return;
  const current = ensureRegions();
  const region = current[options.politeness ?? "polite"];
  const add = (): void => {
    const entry = document.createElement("div");
    entry.textContent = message;
    region.append(entry);
    setTimeout(() => {
      entry.remove();
    }, messageLifetime);
  };
  // Held back only while the regions are new; after that a message is in the page at once.
  const wait = settleTime - (performance.now() - current.createdAt);
  if (wait > 0) setTimeout(add, wait);
  else add();
}
