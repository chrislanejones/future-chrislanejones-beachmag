import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { isAdmin, requireAdmin } from "./authz";
import { requiredText } from "./rateLimits";

// The people who get the Christmas card, one private link each (ADR-027).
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
    return await ctx.db.query("christmasCards").order("desc").take(500);
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const name = cardName(args.name);
    const code = await freshCode(ctx);
    await ctx.db.insert("christmasCards", { code, name, updatedAt: Date.now() });
    return code;
  },
});

// The link stays the same, so one already sent keeps working.
export const rename = mutation({
  args: { id: v.id("christmasCards"), name: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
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

// For the card itself, through /christmas in http.ts.
export const byCode = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    if (!CODE.test(code)) return null;
    const card = await ctx.db
      .query("christmasCards")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    return card && { name: card.name };
  },
});
