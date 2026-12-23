/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const OWNER = "user_owner_test";

describe("Christmas cards", () => {
  const saved = process.env.ADMIN_USER_IDS;
  beforeEach(() => {
    process.env.ADMIN_USER_IDS = OWNER;
  });
  afterEach(() => {
    process.env.ADMIN_USER_IDS = saved;
  });
  const setup = () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({ subject: OWNER });
    const ask = async (code: string) => {
      const answer = await t.fetch(`/christmas?code=${encodeURIComponent(code)}`);
      return { answer, body: await answer.json() };
    };
    return { t, owner, ask };
  };

  test("a new person gets a random link that knows their name", async () => {
    const { owner, ask } = setup();
    const code = await owner.mutation(api.christmasCards.create, { name: "  Bob   & Sue " });
    const other = await owner.mutation(api.christmasCards.create, { name: "Zoë" });
    expect(code).toMatch(/^[0-9a-f]{8}$/);
    expect(other).not.toBe(code);
    const { answer, body } = await ask(code);
    expect(answer.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(body).toEqual({ card: { name: "Bob & Sue" } });
  });

  test("a wrong link gets nothing", async () => {
    const { ask } = setup();
    for (const code of ["", "00000000", "Bob", "7f3a9c2e/../x"]) {
      expect((await ask(code)).body).toEqual({ card: null });
    }
  });

  test("a new name keeps the link; a removed person's link stops working", async () => {
    const { owner, ask } = setup();
    const code = await owner.mutation(api.christmasCards.create, { name: "Bbo" });
    const [{ _id: id }] = await owner.query(api.christmasCards.list);
    await owner.mutation(api.christmasCards.rename, { id, name: "Bob" });
    expect((await ask(code)).body).toEqual({ card: { name: "Bob" } });
    await owner.mutation(api.christmasCards.remove, { id });
    expect((await ask(code)).body).toEqual({ card: null });
  });

  test("the owner sees that a card was opened", async () => {
    const { t, owner } = setup();
    const open = (code: string) => t.fetch(`/christmas/opened?code=${code}`, { method: "POST" });
    const opened = async () => (await owner.query(api.christmasCards.list)).map((card) => card.openedAt);
    const code = await owner.mutation(api.christmasCards.create, { name: "Bob" });
    expect((await open("00000000")).status).toBe(204); // a wrong link looks no different
    expect(await opened()).toEqual([undefined]);
    const answer = await open(code);
    expect(answer.status).toBe(204);
    expect(answer.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const [first] = await opened();
    expect(first).toBeGreaterThan(0);
    await open(code);
    expect(await opened()).toEqual([first]); // only the first time is kept
  });

  test("names that would not fit the cover are refused", async () => {
    const { owner } = setup();
    for (const name of ["   ", "x".repeat(41), "<b>Bob</b>", "Bob 2"]) {
      await expect(owner.mutation(api.christmasCards.create, { name })).rejects.toThrow();
    }
  });

  test("only the owner sees or changes the list", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.christmasCards.create, { name: "Bob" });
    const [{ _id: id }] = await owner.query(api.christmasCards.list);
    for (const who of [t, t.withIdentity({ subject: "user_someone_else" })]) {
      expect(await who.query(api.christmasCards.list)).toEqual([]);
      await expect(who.mutation(api.christmasCards.create, { name: "Eve" })).rejects.toThrow();
      await expect(who.mutation(api.christmasCards.rename, { id, name: "Eve" })).rejects.toThrow();
      await expect(who.mutation(api.christmasCards.remove, { id })).rejects.toThrow();
    }
  });
});
