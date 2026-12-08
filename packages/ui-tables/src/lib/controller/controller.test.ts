import { describe, expect, it, vi } from "vitest";
import { TableController } from "./controller.svelte.js";
import { attach, type TableLink } from "./link.js";

const table = (): TableLink => ({ reveal: vi.fn<TableLink["reveal"]>(), form: () => null });

describe("a table's controller", () => {
  it("starts unsorted on the first page of 25, or as it is told", () => {
    const plain = new TableController();
    const told = new TableController({
      sort: [{ field: "name", direction: "desc" }],
      page: 3,
      pageSize: 10,
    });
    expect([plain.sort, plain.page, plain.pageSize, plain.attached]).toEqual([[], 1, 25, false]);
    expect([told.sort, told.page, told.pageSize]).toEqual([
      [{ field: "name", direction: "desc" }],
      3,
      10,
    ]);
  });

  it("drives one table at a time, and the next one once that has gone", () => {
    const controller = new TableController();
    const first = controller[attach](table());
    expect([controller.attached, controller[attach](table())]).toEqual([true, undefined]);
    first?.release();
    expect(controller.attached).toBe(false);
    expect(controller[attach](table())?.wanted).toBeUndefined();
  });

  it("scrolls its table at once, by the behavior it is given", () => {
    const controller = new TableController();
    const link = table();
    controller[attach](link);
    controller.scrollToColumn("june");
    controller.scrollToColumn("july", { behavior: "smooth" });
    expect(link.reveal).toHaveBeenNthCalledWith(1, "june", "instant");
    expect(link.reveal).toHaveBeenNthCalledWith(2, "july", "smooth");
  });

  it("keeps the last column asked for until a table is there, and hands it over once", () => {
    const controller = new TableController();
    controller.scrollToColumn("june");
    controller.scrollToColumn("july");
    const link = table();
    const attached = controller[attach](link);
    expect(attached?.wanted).toBe("july");
    expect(link.reveal).not.toHaveBeenCalled();
    attached?.release();
    expect(controller[attach](table())?.wanted).toBeUndefined();
  });
});
