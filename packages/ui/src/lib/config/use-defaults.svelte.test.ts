import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import Button from "../button/button.svelte";
import type { ButtonProps } from "../button/types.js";
import { parts, stage, text } from "../testing/stage.fixture.js";

type Variant = NonNullable<ButtonProps["variant"]>;

describe("default props from config", () => {
  it("follow the state a function config reads, and never beat a prop", async () => {
    let variant = $state<Variant>("ghost");
    const { container } = await stage(
      Button,
      [{ children: text("Save") }, { children: text("Delete"), variant: "primary" }],
      { config: () => ({ defaults: { Button: { variant } } }) },
    );
    const [fromConfig, own] = parts(container, "button");
    expect(fromConfig.dataset.variant).toBe("ghost");
    expect(own.dataset.variant).toBe("primary");

    variant = "text";
    flushSync();

    expect(fromConfig.dataset.variant).toBe("text");
    expect(own.dataset.variant).toBe("primary");
  });

  it("come from the nearest config, key by key", async () => {
    const { container } = await stage(Button, [{ children: text("Save") }], {
      config: { defaults: { Button: { size: "lg" } } },
    });
    const [button] = parts(container, "button");
    expect(button.dataset.size).toBe("lg");
    // The library's own default for what config leaves out.
    expect(button.dataset.variant).toBe("secondary");
  });
});
