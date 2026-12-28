import { describe, expect, test } from "vitest";
import { kindOf, pageOf, searchCards } from "./holiday-cards";

describe("holiday cards list", () => {
  test("a card without a kind is a Christmas card", () => {
    expect(kindOf({})).toBe("christmas");
    expect(kindOf({ kind: "holidays" })).toBe("holidays");
  });

  test("search ignores case and accents, and finds a link's code", () => {
    const cards = [{ name: "Zoë", code: "0a1b2c3d" }, { name: "Bob & Sue", code: "ffffffff" }];
    expect(searchCards(cards, " zoe ")).toEqual([cards[0]]);
    expect(searchCards(cards, "SUE")).toEqual([cards[1]]);
    expect(searchCards(cards, "0a1b")).toEqual([cards[0]]);
    expect(searchCards(cards, "")).toEqual(cards);
    expect(searchCards(cards, "nobody")).toEqual([]);
  });

  test("pages hold 20, and removing the last card on a page steps back", () => {
    const items = Array.from({ length: 41 }, (_, i) => i);
    expect(pageOf(items, 1).items).toHaveLength(20);
    expect(pageOf(items, 3)).toEqual({ pages: 3, current: 3, start: 40, items: [40] });
    expect(pageOf(items.slice(0, 40), 3)).toMatchObject({ pages: 2, current: 2 });
    expect(pageOf([], 1)).toEqual({ pages: 1, current: 1, start: 0, items: [] });
  });
});
