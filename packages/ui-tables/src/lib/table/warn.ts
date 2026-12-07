import { DEV } from "esm-env";

/** The warnings of a component in development: each thing it is about is said once. */
export function warnOnce(name: string): (about: string, message: string) => void {
  const warned = new Set<string>();
  return (about, message) => {
    if (!DEV || warned.has(about)) return;
    warned.add(about);
    console.warn(`[@privaty/ui-tables] ${name}: ${message}`);
  };
}
