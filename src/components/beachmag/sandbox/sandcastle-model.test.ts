import { describe, expect, test } from "vitest";
import { say } from "./edition-words";
import { castleReducer, DIG_MS, FILL_MS, MOLD_MS, moundsAt, MOUND_HEIGHT, onBeach, pieceElevation, PIECE_HEIGHT, settleMs, type CastleState, type CastleTool } from "./sandcastle-model";

const empty: CastleState = { pieces: [], history: [], nextId: 1, message: "" };
const play = (state: CastleState, ...moves: [CastleTool, number, number][]) =>
  moves.reduce((s, [tool, x, z]) => castleReducer(s, { type: "place", tool, x, z, rotated: false }), state);

describe("the beach", () => {
  test("reaches 17 by 13 spots at most", () => {
    expect(onBeach(8, 6)).toBe(true);
    expect(onBeach(-8, -6)).toBe(true);
    expect(onBeach(9, 0)).toBe(false);
    expect(onBeach(0, 7)).toBe(false);
    expect(onBeach(.5, 0)).toBe(false);
  });
  test("ignores taps off the sand", () => {
    expect(play(empty, ["tower", 9, 0])).toBe(empty);
  });
});

describe("moldable sand", () => {
  test("piling heaps up to two mounds", () => {
    const s = play(empty, ["pile", 0, 0], ["pile", 0, 0], ["pile", 0, 0]);
    expect(moundsAt(s.pieces, 0, 0)).toBe(2);
    expect(s.message).toMatch(/as tall as the sand/);
  });
  test("pieces built on a mound sit higher", () => {
    const s = play(empty, ["pile", 0, 0], ["pile", 0, 0], ["bucket", 0, 0], ["tower", 0, 0]);
    const tower = s.pieces.find(p => p.kind === "tower")!;
    expect(pieceElevation(s.pieces, tower)).toBeCloseTo(2 * MOUND_HEIGHT + PIECE_HEIGHT.bucket);
  });
  test("digging lowers a mound before it cuts a moat", () => {
    let s = play(empty, ["pile", 0, 0], ["moat", 0, 0]);
    expect(moundsAt(s.pieces, 0, 0)).toBe(0);
    expect(s.pieces.some(p => p.kind === "moat")).toBe(false);
    s = play(s, ["moat", 0, 0]);
    expect(s.pieces.filter(p => p.kind === "moat")).toHaveLength(1);
  });
  test("piling on a moat fills it back in", () => {
    const s = play(empty, ["moat", 0, 0], ["pile", 0, 0]);
    expect(s.pieces).toHaveLength(0);
    expect(s.message).toMatch(/filled back in/);
  });
  test("you can't pile or dig under a castle", () => {
    const s = play(empty, ["tower", 0, 0]);
    expect(play(s, ["pile", 0, 0]).pieces).toEqual(s.pieces);
    expect(play(s, ["moat", 0, 0]).pieces).toEqual(s.pieces);
  });
  test("erasing removes the castle before the sand under it", () => {
    let s = play(empty, ["pile", 0, 0], ["tower", 0, 0], ["flag", 0, 0]);
    s = play(s, ["erase", 0, 0]);
    expect(s.pieces.map(p => p.kind).sort()).toEqual(["mound", "tower"]);
    s = play(s, ["erase", 0, 0], ["erase", 0, 0]);
    expect(s.pieces).toHaveLength(0);
  });
  test("nothing can be built in a moat", () => {
    const s = play(empty, ["moat", 0, 0]);
    expect(play(s, ["tower", 0, 0]).message).toMatch(/moat/);
    expect(play(s, ["flag", 0, 0]).message).toMatch(/sink/);
  });
});

describe("stacking still works", () => {
  test("bucket, bucket, tower is the tallest", () => {
    const s = play(empty, ["bucket", 0, 0], ["bucket", 0, 0], ["tower", 0, 0], ["bucket", 0, 0]);
    expect(s.pieces.map(p => p.level)).toEqual([0, 1, 2]);
    expect(s.message).toMatch(/Three stories/);
  });
  test("undo restores the sand too", () => {
    const s = play(empty, ["pile", 0, 0], ["pile", 0, 0]);
    expect(moundsAt(castleReducer(s, { type: "undo" }).pieces, 0, 0)).toBe(1);
  });
});

describe("pacing", () => {
  test("the next spot of a moat opens before the shovel and water finish", () => {
    expect(settleMs("moat")).toBeLessThan(DIG_MS);
    expect(DIG_MS + FILL_MS).toBeLessThanOrEqual(1000);
  });
  test.each(["tower", "bucket", "wall", "pile"] as const)("%s opens the next tap before its mold has lifted away", tool => {
    expect(settleMs(tool)).toBeLessThan(MOLD_MS);
    expect(settleMs(tool)).toBeGreaterThan(0);
  });
  test.each(["flag", "shell", "erase"] as const)("%s has no animation, so it never waits", tool => {
    expect(settleMs(tool)).toBe(0);
  });
});

describe("messages", () => {
  test("apostrophes are real ones, not garbled bytes", () => {
    const fort = play(empty, ...[-1, 1].flatMap(x => [-1, 1].map(z => ["tower", x, z] as [CastleTool, number, number])),
      ["wall", 0, -1], ["wall", 0, 1], ["wall", -1, 0], ["wall", 1, 0]);
    expect(fort.message).toContain("that’s a fort");
    expect(play(fort, ["moat", 3, 3]).message).toContain("that’s a proper fort");
    expect(say("christmas", play(empty, ["shell", 0, 0], ["shell", 1, 0]).message)).toBe("The Nativity is already on the beach. Remove it or undo to move it.");
    expect(say("christmas", play(empty, ["flag", 0, 0], ["flag", 0, 0]).message)).toBe("There’s already a candy cane there. Pick another spot.");
  });
});
