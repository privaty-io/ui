import { describe, expect, it } from "vitest";
import { paramBinding, type Router } from "./param.js";

interface Stage {
  router: Router;
  /** Where the router was asked to go, and whether to replace the entry. */
  gone: [string, boolean][];
  /** The navigation that is on its way ends: the page is there, or it was overtaken. */
  arrive: () => Promise<void>;
  fail: () => Promise<void>;
}

// The binding lets go of a navigation in a `finally` after its `catch`: a few turns later.
async function turns(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

function stage(start: string): Stage {
  let url = new URL(start);
  let last: { url: URL; resolve: () => void; reject: (error: Error) => void } | undefined;
  const gone: Stage["gone"] = [];
  const router: Router = {
    url: () => url,
    go: (next, replace) => {
      gone.push([decodeURIComponent(next.search), replace]);
      return new Promise<void>((resolve, reject) => {
        last = { url: next, resolve, reject };
      });
    },
  };
  return {
    router,
    gone,
    arrive: async () => {
      if (last !== undefined) url = last.url;
      last?.resolve();
      await turns();
    },
    fail: async () => {
      last?.reject(new Error("navigation aborted"));
      await turns();
    },
  };
}

const page = "https://shop.example/products?tab=all";

describe("a search parameter as the place of a view", () => {
  it("reads its own parameter, and nothing where the address has none", () => {
    const { router } = stage(`${page}&q=%7B%22limit%22%3A5%7D`);
    expect(paramBinding("q", {}, router).read()).toBe('{"limit":5}');
    expect(paramBinding("list", {}, router).read()).toBeNull();
  });

  it("goes to the same page with its parameter set, and keeps the others", async () => {
    const { router, gone, arrive } = stage(page);
    const binding = paramBinding("q", {}, router);
    binding.write('{"limit":5}');
    await arrive();
    expect([gone, binding.read()]).toEqual([[['?tab=all&q={"limit":5}', true]], '{"limit":5}']);
  });

  it("takes its parameter out for the empty text, and leaves the others", async () => {
    const { router, gone, arrive } = stage(`${page}&q=old&sort=name`);
    paramBinding("q", {}, router).write("");
    await arrive();
    expect(gone).toEqual([["?tab=all&sort=name", true]]);
  });

  it("adds a history entry where it is asked to, except for a write that asks to replace", async () => {
    const { router, gone, arrive } = stage(page);
    const binding = paramBinding("q", { history: "push" }, router);
    binding.write("a");
    await arrive();
    binding.write("b", { replace: true });
    await arrive();
    expect(gone.map(([, replace]) => replace)).toEqual([false, true]);
  });
});

describe("two views that write in one moment", () => {
  it("builds on where the page is going, so that neither takes the other's out", async () => {
    const { router, gone, arrive } = stage(page);
    const [first, second] = [paramBinding("q", {}, router), paramBinding("list", {}, router)];
    first.write("a");
    second.write("b");
    await arrive();
    expect(gone.at(-1)?.at(0)).toBe("?tab=all&q=a&list=b");
    expect([first.read(), second.read()]).toEqual(["a", "b"]);
    // Once the page is there, the page's address is what counts again.
    first.write("");
    await arrive();
    expect(gone.at(-1)?.at(0)).toBe("?tab=all&list=b");
  });

  it("takes a navigation that is overtaken or left for no failure, and forgets it", async () => {
    const { router, gone, arrive, fail } = stage(page);
    const [first, second] = [paramBinding("q", {}, router), paramBinding("list", {}, router)];
    first.write("a");
    await fail();
    second.write("b");
    await arrive();
    expect(gone.at(-1)?.at(0)).toBe("?tab=all&list=b");
  });
});
