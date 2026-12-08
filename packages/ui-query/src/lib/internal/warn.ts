import { DEV } from "esm-env";

/** Says something to whoever is building with the package. Nothing is said in production. */
export function warn(what: string, message: string): void {
  if (DEV) console.warn(`[@privaty/ui-query] ${what}: ${message}`);
}
