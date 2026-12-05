import type { ShownToast, ToastDismissReason, ToastOptions } from "./types.js";

// The toasts there are, in the order they were raised. Module state, because `toast()` has to
// work where there is no component: it is created in the browser and never on a server, so
// nothing passes from one request to another.

export interface ToastEntry {
  /** Its own, where an id is not: a toast on its way out may share its id with a new one. */
  readonly key: number;
  readonly id: string;
  toast: ShownToast;
  /** Goes up when the toast is replaced or updated: its time starts again. */
  revision: number;
  /** On its way out. */
  leaving: boolean;
  reason: ToastDismissReason | null;
}

export class ToastStore {
  entries = $state<ToastEntry[]>([]);
  /** How many toasters are mounted. */
  regions = $state(0);
  /** How many toasts the toaster shows at once. */
  limit = $state(3);
  #count = 0;

  /**
   * The ones on screen, the oldest first: as many as there is room for, and those leaving.
   *
   * A getter, not a `$derived`: the store is made by whoever asks for it first, which may be
   * a component, and a derived belongs to the component it was created in and dies with it.
   */
  get shown(): ToastEntry[] {
    if (this.regions === 0) return [];
    let room = this.limit;
    return this.entries.filter((entry) => {
      if (entry.leaving) return true;
      room -= 1;
      return room >= 0;
    });
  }

  #find(id: string): ToastEntry | undefined {
    return this.entries.find((entry) => entry.id === id && !entry.leaving);
  }

  /** Adds a toast, or puts it in the place of the one that has its id. */
  show(options: ToastOptions): string {
    this.#count += 1;
    const key = this.#count;
    const id = options.id ?? `toast-${String(key)}`;
    const toast = { ...options, id };
    const entry = this.#find(id);
    if (entry) {
      entry.toast = toast;
      entry.revision += 1;
    } else {
      this.entries.push({ key, id, toast, revision: 0, leaving: false, reason: null });
    }
    return id;
  }

  update(id: string, options: ToastOptions): void {
    const entry = this.#find(id);
    if (!entry) return;
    entry.toast = { ...entry.toast, ...options, id };
    entry.revision += 1;
  }

  /**
   * Starts a toast on its way out, or takes away one that is still waiting. With a reason its
   * `ondismiss` is told. Without an id it is all of them.
   */
  leave(id: string | undefined, reason: ToastDismissReason | null): void {
    const visible = new Set(this.shown.map((entry) => entry.key));
    const told = this.entries.filter(
      (entry) => !entry.leaving && (id === undefined || entry.id === id),
    );
    const gone = new Set<number>();
    for (const entry of told) {
      if (visible.has(entry.key)) {
        entry.leaving = true;
        entry.reason = reason;
      } else {
        gone.add(entry.key);
      }
    }
    if (gone.size > 0) this.entries = this.entries.filter((entry) => !gone.has(entry.key));
    if (reason !== null) for (const entry of told) entry.toast.ondismiss?.({ reason });
  }

  /** No toaster is left to show a toast its way out: those on it are gone. */
  settle(): void {
    if (this.regions === 0) this.entries = this.entries.filter((entry) => !entry.leaving);
  }

  /** The toast has left the page. */
  remove(key: number): void {
    this.entries = this.entries.filter((entry) => entry.key !== key);
  }
}
