import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { isAdmin, requireAdmin } from "./authz";
import { requiredText } from "./rateLimits";
import { cardKind } from "./schema";

// The people who get a holiday card, one private link each (ADR-027), plus one
// public "everyone" link per kind of card for the blog and the site (ADR-028).
// Names go only to the owner, or to whoever holds that person's link.

const CODE = /^[0-9a-f]{8}$/;

// The cover has room for 40 characters, and draws only these.
function cardName(raw: string): string {
  const name = requiredText(raw, "Name", 40).replace(/\s+/g, " ");
  if (/[^\p{L}\p{M}\s'’.,&-]/u.test(name)) {
    throw new ConvexError("Use letters, spaces and . , & - ' only");
  }
  return name;
}

// Eight random hex characters. Convex's Math.random is a strong, seeded generator.
async function freshCode(ctx: MutationCtx): Promise<string> {
  for (;;) {
    const code = Array.from({ length: 8 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("");
    const taken = await ctx.db
      .query("christmasCards")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!taken) return code;
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdmin(ctx))) return [];
    return await ctx.db
      .query("christmasCards")
      .withIndex("by_everyone", (q) => q.eq("everyone", undefined))
      .order("desc")
      .take(500);
  },
});

const everyoneCards = (ctx: QueryCtx) =>
  ctx.db
    .query("christmasCards")
    .withIndex("by_everyone", (q) => q.eq("everyone", true))
    .take(10); // one per kind

export const listEveryone = query({
  args: {},
  handler: async (ctx) => ((await isAdmin(ctx)) ? await everyoneCards(ctx) : []),
});

// The public link. It is on the blog, so asking again gives the same one back.
export const createEveryone = mutation({
  args: { kind: cardKind },
  handler: async (ctx, { kind }) => {
    await requireAdmin(ctx);
    const made = (await everyoneCards(ctx)).find((card) => card.kind === kind);
    if (made) return made.code;
    const code = await freshCode(ctx);
    await ctx.db.insert("christmasCards", {
      code,
      name: "everyone",
      kind,
      everyone: true,
      updatedAt: Date.now(),
    });
    return code;
  },
});

async function requirePersonal(ctx: MutationCtx, id: Id<"christmasCards">) {
  if ((await ctx.db.get("christmasCards", id))?.everyone) {
    throw new ConvexError("The link for everyone is public, so it stays as it is");
  }
}

export const create = mutation({
  args: { name: v.string(), kind: v.optional(cardKind) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const name = cardName(args.name);
    const code = await freshCode(ctx);
    await ctx.db.insert("christmasCards", {
      code,
      name,
      kind: args.kind ?? "christmas",
      updatedAt: Date.now(),
    });
    return code;
  },
});

// The link stays the same, so one already sent keeps working.
export const rename = mutation({
  args: { id: v.id("christmasCards"), name: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await requirePersonal(ctx, args.id);
    await ctx.db.patch(args.id, {
      name: cardName(args.name),
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("christmasCards") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await requirePersonal(ctx, args.id);
    await ctx.db.delete(args.id);
  },
});

// The card says it has been opened, through /christmas/opened in http.ts.
export const markOpened = internalMutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    if (!CODE.test(code)) return;
    const card = await ctx.db
      .query("christmasCards")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (card && !card.openedAt) await ctx.db.patch(card._id, { openedAt: Date.now() });
  },
});

// For the card itself, through /christmas in http.ts. A Christmas card's answer
// is only the name, as it was before there were other kinds.
export const byCode = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    if (!CODE.test(code)) return null;
    const card = await ctx.db
      .query("christmasCards")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!card) return null;
    return card.kind === "holidays" ? { name: card.name, kind: card.kind } : { name: card.name };
  },
});
