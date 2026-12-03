// Reading the markup a server rendered, for the tests that run without a document.

/**
 * The markup without its class attributes. The class names hold the names of the attributes
 * they react to, so they are left out of what a test searches.
 */
export function attributes(html: string): string {
  return html.replaceAll(/ class="[^"]*"/gu, "");
}

/** The opening tag that holds `marker`, without its classes. A class name can hold a `>`. */
export function tag(html: string, marker: string): string {
  const plain = attributes(html);
  const start = plain.lastIndexOf("<", plain.indexOf(marker));
  return plain.slice(start, plain.indexOf(">", start) + 1);
}

/** Every opening tag that holds `marker`, in the order of the markup, without its classes. */
export function tags(html: string, marker: string): string[] {
  const plain = attributes(html);
  const found: string[] = [];
  for (let at = plain.indexOf(marker); at !== -1; at = plain.indexOf(marker, at + 1)) {
    const start = plain.lastIndexOf("<", at);
    found.push(plain.slice(start, plain.indexOf(">", start) + 1));
  }
  return found;
}

/** The value of an attribute of an opening tag. Undefined when the tag does not have it. */
export function attribute(element: string, name: string): string | undefined {
  return new RegExp(` ${name}="([^"]*)"`, "u").exec(element)?.[1];
}
