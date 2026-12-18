"use client";

import Image from "next/image";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { ContentBoundary } from "@/components/coastal/live-content";
import GalleryDrawer from "./gallery-drawer";

type EventHeroProps = {
  slug: string;
  name: string;
  series?: string;
  description: string;
  canceled?: boolean;
  initialPhotos: Doc<"eventPhotos">[];
  /** The event's own photo from events.ts, shown when the admin has none for it. */
  photo?: HeroPhoto;
};

type HeroPhoto = Pick<Doc<"eventPhotos">, "url" | "alt" | "caption" | "credit" | "stock">;

export function EventHero(props: EventHeroProps) {
  return <ContentBoundary key={props.slug} fallback={<EventHeroContent {...props} photos={withOwnPhoto(props.initialPhotos, props.photo)} />}>
    <LiveEventHero {...props} />
  </ContentBoundary>;
}

function LiveEventHero(props: EventHeroProps) {
  const photos = useQuery(api.eventPhotos.list, { eventSlug: props.slug });
  // Titles saved in the admin show at once; the page's own copy can be a minute old.
  const titles = useQuery(api.eventTitles.get, { eventSlug: props.slug });
  const named = titles ? { name: titles.name, series: titles.series || undefined } : {};
  return <EventHeroContent {...props} {...named} photos={withOwnPhoto(photos ?? props.initialPhotos, props.photo)} />;
}

// Admin photos win; the event's own photo only fills in when there are none.
const withOwnPhoto = (photos: HeroPhoto[], own?: HeroPhoto) => (photos.length || !own ? photos : [own]);

function EventHeroContent({ name, series, description, canceled, photos }: Pick<EventHeroProps, "name" | "series" | "description" | "canceled"> & { photos: HeroPhoto[] }) {
  // Gallery order is shared with the admin: the first photo is the main photo.
  const main = photos[0];
  // Only real captions print on the polaroids; alt text is too long for the card.
  const gallery = photos.slice(0, 5).map((photo) => ({ src: photo.url, alt: photo.alt,
    description: [photo.caption, photo.stock ? "Stock image" : "", photo.credit].filter(Boolean).join(" · ") }));
  return <header className={`event-detail-heading${main ? " has-photo" : ""}`}>
    <div>
      {/* A recurring meetup names itself here; the title is that month's episode. */}
      <p className="label">{series ? series.toUpperCase() : "ON THE CALENDAR"}</p>
      {/* Beside a photo a long title is cut to three lines; the full title shows on hover. */}
      <h1 title={name}>{name}</h1>
      <p className="event-detail-intro">{description}</p>
    </div>
    {main && <div className="event-hero-media">
      <figure className="event-main-photo">
        <Image src={main.url} alt={main.alt} width={1200} height={900}
          sizes="(max-width: 900px) 85vw, 540px" preload />
        {canceled && <CanceledStamp />}
        {(main.caption || main.stock || main.credit) && <figcaption>
          {main.caption && <p>{main.caption}</p>}
          {(main.stock || main.credit) && <small>{[main.stock ? "Stock image" : "", main.credit].filter(Boolean).join(" · ")}</small>}
        </figcaption>}
      </figure>
      {photos.length > 1 && <GalleryDrawer photos={gallery} title={series ? `${series}: ${name}` : name} description="Photos from this event.">
        <button type="button" className="event-gallery-open">Open gallery <span aria-hidden="true">↗</span></button>
      </GalleryDrawer>}
    </div>}
  </header>;
}

/** A red rubber stamp across the photo of an event that was called off. */
function CanceledStamp() {
  return <p className="canceled-stamp"><span>Canceled</span></p>;
}
