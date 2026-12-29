import { applyTitles, eventTitle, HOME_EVENTS, type EventTitles, type HomeEvent } from "@/components/beachmag/events";

/** What the Media Manager needs of an `eventPhotos` row. */
export type EventPhotoRow = { _id: string; eventSlug: string; url: string; alt: string };

/** A picture as an event page shows it. `media` is its library row, if it has one. */
export type EventPicture<M> = { key: string; url: string; alt: string; media?: M };
export type EventShelf<M> = { slug: string; title: string; start: string; pictures: EventPicture<M>[] };

/**
 * Every event with pictures, newest event first, each picture in page order.
 * The photos saved on the event decide this, not a label on the library row,
 * so the shelves always match the event pages. Like those pages, an event with
 * no saved photos falls back to the one in the code.
 */
export function eventShelves<M extends { url: string }>(
  photos: EventPhotoRow[],
  library: M[],
  titles?: EventTitles[] | null,
  events: HomeEvent[] = HOME_EVENTS,
): EventShelf<M>[] {
  const byUrl = new Map(library.map((media) => [media.url, media]));
  const bySlug = new Map<string, EventPhotoRow[]>();
  for (const photo of photos) bySlug.set(photo.eventSlug, [...(bySlug.get(photo.eventSlug) ?? []), photo]);

  return applyTitles(events, titles)
    .map((event) => {
      const saved = bySlug.get(event.slug);
      const shown = saved
        ? saved.map((photo) => ({ key: photo._id, url: photo.url, alt: photo.alt }))
        : event.photo
          ? [{ key: event.slug, url: event.photo.src, alt: event.photo.alt }]
          : [];
      return {
        slug: event.slug,
        title: eventTitle(event),
        start: event.start,
        pictures: shown.map((picture) => ({ ...picture, media: byUrl.get(picture.url) })),
      };
    })
    .filter((shelf) => shelf.pictures.length > 0)
    .sort((a, b) => b.start.localeCompare(a.start));
}

/** One of each picture: the same one can be on several events, or twice on one. */
export function uniquePictures<M>(shelves: EventShelf<M>[]): EventPicture<M>[] {
  const seen = new Map<string, EventPicture<M>>();
  for (const { pictures } of shelves) for (const picture of pictures) if (!seen.has(picture.url)) seen.set(picture.url, picture);
  return [...seen.values()];
}

/** "/events/cowork.jpg" is `cowork.jpg`, `image/jpeg`: a library row for a picture that has none. */
export function libraryEntry({ url, alt }: { url: string; alt: string }) {
  const filename = decodeURIComponent(url.split(/[?#]/)[0].split("/").pop() || "event-photo");
  const type = { jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp", avif: "avif", gif: "gif" }[filename.split(".").pop()?.toLowerCase() ?? ""];
  return { url, filename, altText: alt, ...(type && { mimeType: `image/${type}` }) };
}
