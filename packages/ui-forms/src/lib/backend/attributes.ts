/**
 * Copies onto `target` what a spread of `source` would take, a getter as a getter: an attribute
 * that follows the page (the action of a remote form) goes on following it.
 */
export function carry<Target extends object>(target: Target, source: object): Target {
  for (const key of Reflect.ownKeys(source)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(source, key);
    if (descriptor?.enumerable === true) Reflect.defineProperty(target, key, descriptor);
  }
  return target;
}
