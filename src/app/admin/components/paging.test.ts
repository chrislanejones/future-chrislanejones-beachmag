import { describe, expect, test } from "vitest";
import { pageOf } from "./paging";
import { moved } from "./useReorder";

describe("admin lists", () => {
  test("the eleventh item goes to page 2", () => {
    const items = Array.from({ length: 11 }, (_, i) => i);
    expect(pageOf(items.slice(0, 10), 1, 10).pages).toBe(1);
    expect(pageOf(items, 1, 10).items).toHaveLength(10);
    expect(pageOf(items, 2, 10)).toEqual({ pages: 2, current: 2, start: 10, total: 11, items: [10] });
  });

  test("removing the last item on a page steps back", () => {
    expect(pageOf([1, 2], 2, 2)).toMatchObject({ pages: 1, current: 1 });
    expect(pageOf([], 1, 10)).toEqual({ pages: 1, current: 1, start: 0, total: 0, items: [] });
  });

  test("moving a row up or down keeps the others in order", () => {
    expect(moved(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moved(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
  });
});
