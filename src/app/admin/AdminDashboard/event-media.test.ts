import { describe, expect, test } from "vitest";
import type { HomeEvent } from "@/components/beachmag/events";
import { eventShelves, libraryEntry, uniquePictures } from "./event-media";

const event = (slug: string, start: string, extra: Partial<HomeEvent> = {}): HomeEvent => ({ slug, start, name: slug, place: "", description: "", ...extra });
const coded = { src: "/events/code.jpg", alt: "From the code" };
const events = [
  event("old", "2026-10-01T09:00"),
  event("new", "2026-12-01T09:00", { series: "Meetup" }),
  event("cowork-1", "2026-11-01T09:00", { photo: coded }),
  event("cowork-2", "2026-11-08T09:00", { photo: coded }),
  event("bare", "2026-11-20T09:00"),
];
const photo = (_id: string, eventSlug: string, url: string) => ({ _id, eventSlug, url, alt: _id });
const library = [{ url: "/a.jpg", id: 1 }];

describe("eventShelves", () => {
  const shelves = eventShelves([photo("1", "old", "/a.jpg"), photo("2", "old", "/b.jpg"), photo("3", "new", "/a.jpg"), photo("4", "gone", "/c.jpg")], library, [{ eventSlug: "old", series: "", name: "Renamed" }], events);

  test("lists events with pictures, newest first, with admin titles", () => {
    expect(shelves.map((shelf) => shelf.title)).toEqual(["Meetup: new", "cowork-2", "cowork-1", "Renamed"]);
  });

  test("pairs each picture with its library row, or none", () => {
    expect(shelves[3].pictures).toEqual([
      { key: "1", url: "/a.jpg", alt: "1", media: library[0] },
      { key: "2", url: "/b.jpg", alt: "2", media: undefined },
    ]);
  });

  test("uses the photo in the code only when the event has none saved", () => {
    expect(shelves[1].pictures).toMatchObject([{ url: coded.src }]);
    const saved = eventShelves([photo("1", "cowork-1", "/a.jpg")], library, null, events);
    expect(saved.find((shelf) => shelf.slug === "cowork-1")?.pictures.map((p) => p.url)).toEqual(["/a.jpg"]);
  });

  test("counts a shared picture once", () => {
    expect(uniquePictures(shelves).map((p) => p.url)).toEqual(["/a.jpg", coded.src, "/b.jpg"]);
  });
});

test("libraryEntry names a picture from its address", () => {
  expect(libraryEntry({ url: "/events/cafe%20front.webp?x=1", alt: "Cafe" })).toEqual({ url: "/events/cafe%20front.webp?x=1", filename: "cafe front.webp", altText: "Cafe", mimeType: "image/webp" });
  expect(libraryEntry({ url: "https://utfs.io/f/abc", alt: "" })).toEqual({ url: "https://utfs.io/f/abc", filename: "abc", altText: "" });
});
