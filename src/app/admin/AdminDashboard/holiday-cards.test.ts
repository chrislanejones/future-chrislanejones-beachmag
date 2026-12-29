import { describe, expect, test } from "vitest";
import { kindOf, linkFor, searchCards } from "./holiday-cards";

describe("holiday cards list", () => {
  test("a card without a kind is a Christmas card", () => {
    expect(kindOf({})).toBe("christmas");
    expect(kindOf({ kind: "holidays" })).toBe("holidays");
  });

  test("each kind links to its own site", () => {
    expect(linkFor("christmas", "0a1b2c3d")).toBe("https://christmas.chrislanejones.com/0a1b2c3d");
    expect(linkFor("holidays", "0a1b2c3d")).toBe("https://holiday.chrislanejones.com/0a1b2c3d");
  });

  test("search ignores case and accents, and finds a link's code", () => {
    const cards = [{ name: "Zoë", code: "0a1b2c3d" }, { name: "Bob & Sue", code: "ffffffff" }];
    expect(searchCards(cards, " zoe ")).toEqual([cards[0]]);
    expect(searchCards(cards, "SUE")).toEqual([cards[1]]);
    expect(searchCards(cards, "0a1b")).toEqual([cards[0]]);
    expect(searchCards(cards, "")).toEqual(cards);
    expect(searchCards(cards, "nobody")).toEqual([]);
  });
});
