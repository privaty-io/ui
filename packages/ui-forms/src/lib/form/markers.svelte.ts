import type { FieldMarker } from "@privaty/ui";

/**
 * The marker policy of `marker="auto"`, which marks the minority: optional fields where at least
 * half are required, required fields otherwise. It counts the fields in the form's element once
 * they are in the page, and again when one comes, goes or changes. Until then there is no
 * marker: a server writes none.
 */
export function minorityMarker(
  element: () => HTMLFormElement | null,
  wanted: () => boolean,
): () => FieldMarker {
  let policy = $state<FieldMarker>("none");
  $effect((): (() => void) | undefined => {
    const form = element();
    if (form === null || !wanted()) return undefined;
    const count = (): void => {
      const fields = form.querySelectorAll("[data-field]").length;
      const required = form.querySelectorAll("[data-field][data-required]").length;
      policy = fields === 0 ? "none" : required * 2 >= fields ? "optional" : "required";
    };
    count();
    const observer = new MutationObserver(count);
    observer.observe(form, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-required"],
    });
    return () => {
      observer.disconnect();
    };
  });
  return () => policy;
}
