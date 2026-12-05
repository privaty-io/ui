import { BROWSER, DEV } from "esm-env";
import { ToastStore } from "./store.svelte.js";
import type { ToastFunction, ToastOptions, ToastPromiseMessages } from "./types.js";

let store: ToastStore | undefined;
let warned = false;

/** The toasts of this page. A server has none: it is only ever created in the browser. */
export function toastStore(): ToastStore | undefined {
  if (BROWSER) store ??= new ToastStore();
  return store;
}

// A toast that is raised and never seen is a `Toaster` that was forgotten.
function expectToaster(toasts: ToastStore): void {
  if (!DEV || warned || toasts.regions > 0) return;
  warned = true;
  setTimeout(() => {
    if (toasts.regions > 0) return;
    console.warn(
      "[@privaty/ui] toast(): no Toaster is mounted, so nothing is shown. Put <Toaster /> in the root layout.",
    );
  }, 2000);
}

const options = (message: string | ToastOptions): ToastOptions =>
  typeof message === "string" ? { title: message } : message;

function show(first: string | ToastOptions, more?: ToastOptions): string {
  const given = typeof first === "string" ? { ...more, title: first } : first;
  const toasts = toastStore();
  if (!toasts) return given.id ?? "toast";
  expectToaster(toasts);
  return toasts.show(given);
}

function follow<T>(
  promise: Promise<T> | (() => Promise<T>),
  messages: ToastPromiseMessages<T>,
): Promise<T> {
  const running = typeof promise === "function" ? promise() : promise;
  const id = show({ ...options(messages.loading), loading: true });
  const settle = (message: string | ToastOptions, tone: "positive" | "critical"): void => {
    toastStore()?.update(id, { tone, ...options(message), loading: false });
  };
  running.then(
    (value) => {
      const { success } = messages;
      settle(typeof success === "function" ? success(value) : success, "positive");
    },
    (error: unknown) => {
      const { failure } = messages;
      settle(typeof failure === "function" ? failure(error) : failure, "critical");
    },
  );
  return running;
}

/**
 * Shows a brief message in the page's `Toaster`: `toast("Saved")`, or `toast({ title, … })`.
 * Returns the toast's id, for `toast.update` and `toast.dismiss`.
 */
export const toast: ToastFunction = Object.assign(show, {
  update: (id: string, changes: ToastOptions): void => {
    toastStore()?.update(id, changes);
  },
  dismiss: (id?: string): void => {
    toastStore()?.leave(id, null);
  },
  promise: follow,
});
