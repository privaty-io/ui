export interface QueryLimits {
  maxDepth?: number;
  maxConditions?: number;
  maxListLength?: number;
  maxStringLength?: number;
  maxLimit?: number;
  defaultLimit?: number;
  maxOffset?: number;
  maxTextLength?: number;
}

export const defaultLimits: Readonly<Required<QueryLimits>> = Object.freeze({
  maxDepth: 4,
  maxConditions: 50,
  maxListLength: 100,
  maxStringLength: 1000,
  maxLimit: 100,
  defaultLimit: 50,
  maxOffset: 100_000,
  maxTextLength: 8192,
});

const names = [
  "maxDepth",
  "maxConditions",
  "maxListLength",
  "maxStringLength",
  "maxLimit",
  "defaultLimit",
  "maxOffset",
  "maxTextLength",
] as const satisfies readonly (keyof QueryLimits)[];

/** The eight limits with their defaults filled in. Throws for one that is no limit. */
export function resolveLimits(given: QueryLimits = {}): Readonly<Required<QueryLimits>> {
  const limits = { ...defaultLimits };
  for (const name of names) {
    const value = given[name];
    if (value !== undefined) limits[name] = value;
    const least = name === "maxOffset" ? 0 : 1;
    if (!Number.isInteger(limits[name]) || limits[name] < least) {
      throw new Error(`defineQuery: ${name} must be a whole number of at least ${least}.`);
    }
  }
  if (limits.defaultLimit > limits.maxLimit) {
    throw new Error("defineQuery: defaultLimit must not be above maxLimit.");
  }
  return Object.freeze(limits);
}
