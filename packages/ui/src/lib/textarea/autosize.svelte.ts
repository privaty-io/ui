import { BROWSER } from "esm-env";

// The second of the two ways a text area grows. Where the browser sizes a text area to its
// content in CSS (`field-sizing`), the recipe is all there is. Elsewhere the height is set here,
// from the height of the text. The recipe's smallest and largest height hold on both paths.

function fit(element: HTMLTextAreaElement): void {
  const box = element.parentElement;
  // The box keeps its height while the text is measured, so the page around it does not move.
  // The text area must not be stretched to that height, or it would never be found shorter.
  if (box) box.style.minHeight = `${box.offsetHeight}px`;
  element.style.alignSelf = "flex-start";
  element.style.height = "auto";
  element.style.height = `${element.scrollHeight}px`;
  element.style.alignSelf = "";
  if (box) box.style.minHeight = "";
}

/**
 * Keeps the text area as tall as its text where CSS cannot. Call it while the component
 * initializes. `text` is read to know when the text changed.
 */
export function autosize(element: () => HTMLTextAreaElement | null, text: () => string): void {
  if (!BROWSER || CSS.supports("field-sizing", "content")) return;
  $effect(() => {
    const textarea = element();
    if (!textarea) return;
    // Nothing to a browser that does not know the property. It is what makes this path the
    // only one at work when a test asks for it in a browser that does.
    textarea.style.setProperty("field-sizing", "fixed");
    text();
    fit(textarea);
  });
  $effect(() => {
    const textarea = element();
    let width = textarea?.clientWidth;
    const observer = new ResizeObserver(() => {
      if (!textarea || textarea.clientWidth === width) return;
      width = textarea.clientWidth;
      fit(textarea);
    });
    if (textarea) observer.observe(textarea);
    return () => {
      observer.disconnect();
    };
  });
}
