// The height of content that opens and closes in place. It can only run between lengths, so
// the content's own is measured and written on it as `--ui-content-height`, which the recipe
// takes the height from, and to zero for the closed state. While it is written the content
// is `data-sizing`, and clipped. Once it is open and has arrived, both are taken away again:
// content that grows later is not held to an old height.

const property = "--ui-content-height";

// What is still running. One that is cancelled, by a turn back, is over as well.
async function arrived(node: HTMLElement): Promise<void> {
  await Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
}

/** Lets the content be as tall as it is again. */
export function release(node: HTMLElement): void {
  node.style.removeProperty(property);
  delete node.dataset.sizing;
}

/**
 * The content has just come open: its height runs from where it is to what it needs. From
 * zero when it was not there, and from where it had got to when it was on its way out.
 * `current` says whether this is still the latest turn when it has arrived.
 */
export function grow(node: HTMLElement, current: () => boolean): void {
  const turnedBack = node.style.getPropertyValue(property) !== "";
  const full = `${String(node.scrollHeight)}px`;
  if (!turnedBack) {
    node.style.setProperty(property, "0px");
    node.dataset.sizing = "";
    // Read, so that zero is where the way in starts.
    void node.offsetHeight;
  }
  node.style.setProperty(property, full);
  void arrived(node).then(() => {
    if (current()) release(node);
  });
}

/**
 * The content is about to be closed: the height it has now is written, and read back, so
 * that the browser takes it as where the way out starts. Call it before the closed state is
 * written.
 */
export function holdHeight(node: HTMLElement): void {
  node.style.setProperty(property, `${String(node.getBoundingClientRect().height)}px`);
  node.dataset.sizing = "";
  void node.offsetHeight;
}
