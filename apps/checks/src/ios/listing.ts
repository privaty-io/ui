// What a phone has on screen, as a line for each thing with a name: the tree assistive
// technology is given, which is also what a check finds and presses by. It says what a
// screenshot shows where nobody can look at one.

const entities: Record<string, string> = {
  "&amp;": "&",
  "&apos;": "'",
  "&gt;": ">",
  "&lt;": "<",
  "&quot;": '"',
};

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, name, value] of tag.matchAll(/(\w+)="([^"]*)"/gu)) {
    if (name !== undefined && value !== undefined) {
      found[name] = value.replaceAll(/&\w+;/gu, (entity) => entities[entity] ?? entity);
    }
  }
  return found;
}

// A key of the keyboard has a name too, and there are forty of them.
const counted = new Set(["Key"]);
const unnamed = new Set(["Keyboard", "SecureTextField", "TextField", "TextView", "WebView"]);

/** A line for each visible thing with a name in the source of a screen. */
export function listing(source: string): string[] {
  // A button and the text inside it are one name at one place: the first of them is listed.
  const lines = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const [tag, type] of source.matchAll(/<XCUIElementType(\w+)[^>]*>/gu)) {
    const { height, label, value, visible, width, x, y } = attributes(tag);
    if (type === undefined || visible !== "true") continue;
    if (counted.has(type)) counts.set(type, (counts.get(type) ?? 0) + 1);
    else if ((label ?? "") !== "" || unnamed.has(type)) {
      const said = value === undefined || value === "" ? "" : ` = ${value.slice(0, 30)}`;
      const place = `${x ?? "?"},${y ?? "?"} ${width ?? "?"}x${height ?? "?"}`;
      const key = `${label ?? ""} ${place}`;
      if (!lines.has(key))
        lines.set(key, `${type} "${(label ?? "").slice(0, 40)}"${said} ${place}`);
    }
  }
  return [...lines.values(), ...[...counts].map(([type, count]) => `${type} x${String(count)}`)];
}
