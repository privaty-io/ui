// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

// What a project does to add a variant of its own: the class list goes in config (see the
// Button page), and the name goes here so the prop accepts it.
declare module "@privaty/ui" {
  interface ButtonVariants {
    quiet: true;
  }
}

export {};
