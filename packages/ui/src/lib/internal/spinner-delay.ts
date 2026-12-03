const fallbackDelay = 150;

/** `--ui-delay-spinner` in effect where `element` stands, in milliseconds. */
export function spinnerDelay(element: HTMLElement | null | undefined): number {
  if (!element) return fallbackDelay;
  const value = getComputedStyle(element).getPropertyValue("--ui-delay-spinner").trim();
  const match = /^([\d.]+)(ms|s)?$/u.exec(value);
  if (!match) return fallbackDelay;
  return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
}
