// Reading the markup a server rendered, for the tests that run without a document.

/** Every opening tag that holds `marker`, in the order of the markup, without its classes. */
export function tags(html: string, marker: string): string[] {
  // A class may hold a `>`: a tag ends where no quote is open.
  const all = html.match(/<[a-z0-9]+\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  return all
    .filter((found) => found.includes(marker))
    .map((found) => found.replace(/ class="[^"]*"/u, ""));
}

/** The first opening tag that holds `marker`. Empty when there is none. */
export function tag(html: string, marker: string): string {
  return tags(html, marker).at(0) ?? "";
}

/** The classes of the first opening tag that holds `marker`, each as it is written. */
export function classesOf(html: string, marker: string): string[] {
  const all = html.match(/<[a-z0-9]+\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  const found = all.find((one) => one.includes(marker)) ?? "";
  return (/ class="([^"]*)"/u.exec(found)?.[1] ?? "").split(/\s+/u);
}

/** The value of an attribute of an opening tag. Undefined when the tag does not have it. */
export function attribute(element: string, name: string): string | undefined {
  return new RegExp(` ${name}="([^"]*)"`, "u").exec(element)?.[1];
}

/** The text of the markup, without its tags and the marks Svelte leaves for hydration. */
export function text(html: string): string {
  return (
    html
      .replaceAll(/<!--.*?-->/gsu, "")
      // A class may hold a `>`: a tag ends where no quote is open.
      .replaceAll(/<\/?[a-z0-9]+\b(?:[^>"]|"[^"]*")*>/gu, " ")
      .replaceAll(/\s+/gu, " ")
      .trim()
  );
}
