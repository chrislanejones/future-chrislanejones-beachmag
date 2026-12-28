/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import { byAllOrder } from "./projectOrder";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const OWNER = "user_owner_test";

describe("project update", () => {
  const saved = process.env.ADMIN_USER_IDS;
  beforeEach(() => {
    process.env.ADMIN_USER_IDS = OWNER;
  });
  afterEach(() => {
    process.env.ADMIN_USER_IDS = saved;
  });

  const seed = (t: ReturnType<typeof convexTest>) =>
    t.run((ctx) => ctx.db.insert("projects", {
      title: "PGA Golf Game", description: "A golf game", category: "app",
      githubUrl: "https://github.com/chrislanejones/pga-golf-game",
      vercelUrl: "https://pga.example.com", featured: false, createdAt: 1, updatedAt: 1,
    }));

  test("an empty link removes it; other links stay", async () => {
    const t = convexTest(schema, modules);
    const id = await seed(t);
    await t.withIdentity({ subject: OWNER }).mutation(api.projects.update, { id, githubUrl: "", vercelUrl: "https://pga.example.com" });
    const project = await t.run((ctx) => ctx.db.get(id));
    expect(project?.githubUrl).toBeUndefined();
    expect(project?.vercelUrl).toBe("https://pga.example.com");
  });

  test("a new link replaces the old one", async () => {
    const t = convexTest(schema, modules);
    const id = await seed(t);
    await t.withIdentity({ subject: OWNER }).mutation(api.projects.update, { id, codebergUrl: "https://codeberg.org/chrislanejones/x" });
    const project = await t.run((ctx) => ctx.db.get(id));
    expect(project?.codebergUrl).toBe("https://codeberg.org/chrislanejones/x");
    expect(project?.githubUrl).toBe("https://github.com/chrislanejones/pga-golf-game");
  });

  test("only the owner can update", async () => {
    const t = convexTest(schema, modules);
    const id = await seed(t);
    await expect(t.mutation(api.projects.update, { id, githubUrl: "" })).rejects.toThrow();
  });
});

describe("project order", () => {
  const saved = process.env.ADMIN_USER_IDS;
  beforeEach(() => {
    process.env.ADMIN_USER_IDS = OWNER;
  });
  afterEach(() => {
    process.env.ADMIN_USER_IDS = saved;
  });

  // [title, category, order, featured]
  const LIVE = [
    ["Image Horse", "app", 1, true],
    ["PGA Golf Game", "app", 2, false],
    ["bckgrnd-msc", "app", 3, false],
    ["Alembic - AI Marketing Analytics Platform", "website", 1, true],
    ["VITA Major IT Projects Dashboard", "website", 2, false],
    ["Job Listing Plugin for WordPress with Elementor Theme", "website", 3, false],
    ["Image Horse - Marketing Website", "website", 4, true],
    ["Wheelock Communities - Real Estate Development", "website", 5, false],
    ["Something New", "website", 6, false],
  ] as const;
  const seed = (t: ReturnType<typeof convexTest>) =>
    t.run(async (ctx) => {
      for (const [title, category, order, featured] of LIVE) {
        await ctx.db.insert("projects", { title, category, order, featured, description: "", createdAt: 1, updatedAt: 1 });
      }
    });
  const short = (titles: string[]) => titles.map((title) => title.split(" ")[0] + (title.includes("Marketing Website") ? " site" : ""));

  test("the one-time order sets All work and websites, and keeps home and apps", async () => {
    const t = convexTest(schema, modules);
    await seed(t);
    const homeBefore = (await t.query(api.projects.getFeatured)).map((p) => p.title);

    await t.mutation(internal.projects.applyOrder20261228, { dryRun: true });
    expect((await t.query(api.projects.getAll)).every((p) => p.allOrder === undefined)).toBe(true);

    await t.mutation(internal.projects.applyOrder20261228, { dryRun: false });
    const all = (await t.query(api.projects.getAll)).sort(byAllOrder).map((p) => p.title);
    expect(short(all)).toEqual(["Image", "Image site", "VITA", "PGA", "bckgrnd-msc", "Alembic", "Wheelock", "Job", "Something"]);
    const websites = await t.query(api.projects.getByCategory, { category: "website" });
    expect(short(websites.map((p) => p.title))).toEqual(["Image site", "Alembic", "VITA", "Wheelock", "Job", "Something"]);
    const apps = await t.query(api.projects.getByCategory, { category: "app" });
    expect(short(apps.map((p) => p.title))).toEqual(["Image", "PGA", "bckgrnd-msc"]);
    expect((await t.query(api.projects.getFeatured)).map((p) => p.title)).toEqual(homeBefore);
  });

  test("moving a homepage project works before any homepage number exists, and leaves the other orders", async () => {
    const t = convexTest(schema, modules);
    await seed(t);
    const [first, second, third] = await t.query(api.projects.getFeatured);
    await t.withIdentity({ subject: OWNER }).mutation(api.projects.swapFeaturedOrder, { idA: first._id, idB: second._id });
    const after = await t.query(api.projects.getFeatured);
    expect(after.map((p) => p._id)).toEqual([second._id, first._id, third._id]);
    expect(after.map((p) => p.homeOrder)).toEqual([1, 2, 3]);
    expect(after.map((p) => p.order)).toEqual([second.order, first.order, third.order]);
  });

  test("null removes an order number", async () => {
    const t = convexTest(schema, modules);
    await seed(t);
    const [project] = await t.query(api.projects.getFeatured);
    await t.withIdentity({ subject: OWNER }).mutation(api.projects.update, { id: project._id, order: null, allOrder: 4 });
    const updated = await t.run((ctx) => ctx.db.get(project._id));
    expect(updated?.order).toBeUndefined();
    expect(updated?.allOrder).toBe(4);
  });
});
