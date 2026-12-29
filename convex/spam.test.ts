/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { looksLikeSpam } from "./spam";

const modules = import.meta.glob("./**/*.ts");

describe("looksLikeSpam", () => {
  test.each([
    "We can put you on the first page of Google in 30 days",
    "Get ahead of your competitors in search",
    "I sell high quality backlinks",
    "Send targeted visitors to your site",
    "We will increase your website traffic",
  ])("a pitch: %s", (message) => expect(looksLikeSpam({ message })).toBe(true));

  // Real leads, including the maintenance pages' ready-made SEO message and a link to their own site.
  test.each([
    "Our site is https://example.com and it needs a redesign",
    'I\'m interested in "The Action Plan (With SEO)" for your WordPress maintenance services. Could you tell me more?',
    "Can you help with SEO? Our competitors have better websites.",
    "The first page of our site loads slowly",
  ])("a person: %s", (message) => expect(looksLikeSpam({ message, elapsedMs: 20_000 })).toBe(false));

  test("the hidden box and a too-fast send", () => {
    expect(looksLikeSpam({ message: "Hello there", trap: "x" })).toBe(true);
    expect(looksLikeSpam({ message: "Hello there", elapsedMs: 900 })).toBe(true);
    expect(looksLikeSpam({ message: "Hello there", trap: "" })).toBe(false);
  });
});

describe("a new contact message", () => {
  const contact = { name: "Ada", email: "ada@example.com", message: "Hello, a real message.", source: "contact-page" };
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  const setup = (answer = 200) => {
    vi.useFakeTimers();
    const fetched = vi.fn(async (_url: string, _init: RequestInit) => new Response("{}", { status: answer }));
    vi.stubGlobal("fetch", fetched);
    const t = convexTest(schema, modules);
    rateLimiterTest.register(t);
    return { t, fetched };
  };

  test("emails the owner once it is set up, with the visitor as the reply address", async () => {
    vi.stubEnv("RESEND_API_KEY", "key");
    vi.stubEnv("CONTACT_NOTIFY_EMAIL", "owner@example.com");
    const { t, fetched } = setup();
    await t.mutation(api.contactMessages.create, contact);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(fetched).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetched.mock.calls[0][1].body));
    expect(body).toMatchObject({ to: ["owner@example.com"], reply_to: "ada@example.com", subject: "New message from Ada" });
    expect(body.text).toContain("Hello, a real message.");
  });

  test("spam is kept and marked, and sends no email", async () => {
    vi.stubEnv("RESEND_API_KEY", "key");
    vi.stubEnv("CONTACT_NOTIFY_EMAIL", "owner@example.com");
    const { t, fetched } = setup();
    await t.mutation(api.contactMessages.create, { ...contact, trap: "http://x" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const [row] = await t.run((ctx) => ctx.db.query("contactMessages").collect());
    expect(row.spam).toBe(true);
    expect(row).not.toHaveProperty("trap");
    expect(fetched).not.toHaveBeenCalled();
  });

  test("saves as before when email isn't set up", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const { t, fetched } = setup();
    await t.mutation(api.contactMessages.create, contact);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const [row] = await t.run((ctx) => ctx.db.query("contactMessages").collect());
    expect(row.spam).toBeUndefined();
    expect(fetched).not.toHaveBeenCalled();
  });

  test("only the owner can move a message in or out of spam", async () => {
    vi.stubEnv("ADMIN_USER_IDS", "spam_test_owner");
    const { t } = setup();
    const id = await t.mutation(api.contactMessages.create, contact);
    await expect(t.mutation(api.contactMessages.setSpam, { id, spam: true })).rejects.toThrow();
    await t.withIdentity({ subject: "spam_test_owner" }).mutation(api.contactMessages.setSpam, { id, spam: true });
    expect((await t.run((ctx) => ctx.db.get(id)))?.spam).toBe(true);
  });
});
