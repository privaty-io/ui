// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }

  /** The content security policy the playground was built under: none, `strict` or `strictest`. */
  const PLAYGROUND_CSP: string;
}

// What a project does to add a variant of its own: the class list goes in config (see the
// Button page), and the name goes here so the prop accepts it.
declare module "@privaty/ui" {
  interface ButtonVariants {
    quiet: true;
  }
}

export {};
