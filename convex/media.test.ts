/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const owner = "media_test_owner";
const saved = process.env.ADMIN_USER_IDS;
beforeEach(() => { process.env.ADMIN_USER_IDS = owner; });
afterEach(() => { process.env.ADMIN_USER_IDS = saved; });

test("the Media Manager gets each event's photos in page order, and only for the owner", async () => {
  const t = convexTest(schema, modules);
  const admin = t.withIdentity({ subject: owner });
  const photo = { eventSlug: "meetup", alt: "People", caption: "Hi", credit: "", stock: false };
  await admin.mutation(api.eventPhotos.save, { ...photo, url: "/events/one.jpg" });
  const second = await admin.mutation(api.eventPhotos.save, { ...photo, url: "/events/two.jpg" });
  await admin.mutation(api.eventPhotos.move, { id: second, direction: "up" });
  await admin.mutation(api.media.create, { url: "/events/one.jpg", filename: "one.jpg" });

  const { eventPhotos, unassigned } = await admin.query(api.media.getOrganized);
  expect(eventPhotos.map((p) => p.url)).toEqual(["/events/two.jpg", "/events/one.jpg"]);
  expect(eventPhotos[0]).toEqual({ _id: second, eventSlug: "meetup", url: "/events/two.jpg", alt: "People" });
  expect(unassigned).toHaveLength(1);
  for (const caller of [t, t.withIdentity({ subject: "other_user" })]) {
    expect(await caller.query(api.media.getOrganized)).toMatchObject({ eventPhotos: [], unassigned: [] });
  }
});
