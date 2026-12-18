import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { BeachmagShell } from "@/components/beachmag/shell";
import { CoastalArt } from "@/components/beachmag/coastal-art";
import { HOME_EVENTS, applyTitles, findEvent, eventHref, eventTitle } from "@/components/beachmag/events";
import { EventHero } from "@/components/beachmag/event-gallery";
import { EditionButtons } from "@/components/beachmag/edition-buttons";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import { DEFAULT_OG_IMAGE, metaDescription } from "@/lib/seo";
import { PERSON, SITE_URL, jsonLd } from "@/lib/structured-data";
import { fallbackOnlyAtBuild } from "@/lib/isr-fallback";

export const revalidate = 86400; // once a day; admin saves refresh it at once (api/revalidate)
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => HOME_EVENTS.map(({ slug }) => ({ slug }));

const eventPhotos = (slug: string) => fallbackOnlyAtBuild(new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
  .query(api.eventPhotos.list, { eventSlug: slug }), []);
// The event with any titles saved in the admin (code titles if Convex is down at build).
async function titledEvent(slug: string) {
  const event = findEvent(slug);
  if (!event) return undefined;
  const row = await fallbackOnlyAtBuild(new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
    .query(api.eventTitles.get, { eventSlug: slug }), null);
  return applyTitles([event], row ? [row] : [])[0];
}
const absolute = (url: string) => (url.startsWith("/") ? `${SITE_URL}${url}` : url);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await titledEvent((await params).slug);
  if (!event) return {};
  const url = `${SITE_URL}${eventHref(event)}`;
  const description = metaDescription(event.description);
  // The event's first gallery photo (or its own photo) is its social card.
  const photo = (await eventPhotos(event.slug))[0];
  const images = [{ url: photo?.url ?? event.photo?.src ?? DEFAULT_OG_IMAGE, alt: photo?.alt ?? event.photo?.alt ?? eventTitle(event) }];
  return {
    title: eventTitle(event),
    description,
    alternates: { canonical: url },
    // Unannounced events stay out of search until they have details.
    robots: event.secret ? { index: false, follow: true } : undefined,
    openGraph: { title: eventTitle(event), description, url, type: "website", images },
    twitter: { card: "summary_large_image", title: eventTitle(event), description, images },
  };
}

// schema.org dates need an offset; the registry stores Eastern wall-clock time.
function easternIso(local: string) {
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${local}Z`)).find((part) => part.type === "timeZoneName")?.value.replace("GMT", "");
  return `${local}:00${offset || "-05:00"}`;
}

// Dates in the event registry are Eastern wall-clock values. Format the parts
// in UTC to keep the displayed date/time identical for visitors in every zone.
const dateLabel = (start: string) => new Date(`${start}Z`).toLocaleDateString("en-US", {
  weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
});
const timeLabel = (start: string) => new Date(`${start}Z`).toLocaleTimeString("en-US", {
  hour: "numeric", minute: "2-digit", timeZone: "UTC",
});

export default async function EventPage({ params }: Props) {
  const event = await titledEvent((await params).slug);
  if (!event) notFound();
  const photos = await eventPhotos(event.slug);
  const mapsUrl = event.venue && !event.online ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue)}` : undefined;
  const hasStrip = Boolean(event.tags?.length || event.note || event.url);
  const schema = event.secret ? null : {
    "@context": "https://schema.org", "@type": "Event",
    name: eventTitle(event), description: event.description,
    startDate: easternIso(event.start), endDate: event.end ? easternIso(event.end) : undefined,
    eventStatus: event.canceled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: event.online ? "https://schema.org/OnlineEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
    location: event.online ? { "@type": "VirtualLocation", url: event.url ?? `${SITE_URL}${eventHref(event)}` }
      : event.venue ? { "@type": "Place", name: event.venue.split(",")[0], address: event.venue } : undefined,
    image: photos.length ? photos.map((photo) => absolute(photo.url)) : event.photo ? [absolute(event.photo.src)] : undefined,
    keywords: event.tags?.join(", "),
    organizer: event.organizer ? { "@type": event.organizer === PERSON.name ? "Person" : "Organization", name: event.organizer } : undefined,
    url: `${SITE_URL}${eventHref(event)}`,
  };
  return <BeachmagShell><CoastalArt>
    {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />}
    <article className="event-detail">
      <div className="top"><nav aria-label="Breadcrumb"><Link href="/events">← ALL EVENTS</Link><span> / NORTHEAST FLORIDA</span></nav><EditionButtons /></div>
      <EventHero slug={event.slug} name={event.name} series={event.series} description={event.description} canceled={event.canceled} initialPhotos={photos}
        photo={event.photo && { url: event.photo.src, alt: event.photo.alt, caption: event.photo.caption ?? "", credit: "", stock: false }} />
      <section className="event-ticket" aria-label="Date, location and host">
        <time className="event-ticket-stamp" dateTime={event.start}><span>{new Date(`${event.start}Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</span><b>{event.start.slice(8, 10)}</b><span>{event.start.slice(0, 4)}</span></time>
        <div className="event-ticket-when"><p className="label"><CalendarDays size={16} aria-hidden="true" /> WHEN</p><h2>{dateLabel(event.start)}</h2><p>{timeLabel(event.start)}{event.end ? ` – ${timeLabel(event.end)}` : ""} Eastern</p></div>
        <div className="event-ticket-where"><p className="label"><MapPin size={16} aria-hidden="true" /> WHERE</p><h2>{event.venue ?? "Location to be announced"}</h2>{mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer">Open in Maps ↗</a>}</div>
        {event.organizer && <div className="event-ticket-host"><p className="label"><UserRound size={16} aria-hidden="true" /> HOSTED BY</p><h2>{event.organizer}</h2></div>}
        {hasStrip && <div className="event-ticket-strip">
          {event.tags?.length ? <ul className="event-tags" aria-label="Tags">{event.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
          {event.note && <p className="event-detail-note">{event.note}</p>}
          {event.url && <a className="event-source" href={event.url} target="_blank" rel="noopener noreferrer">{event.urlLabel ?? "Event website / RSVP"} <span aria-hidden="true">↗</span></a>}
        </div>}
      </section>
      {/* Only the sections this event has, so nothing sits beside an empty column. */}
      {(event.details || event.speaker || event.schedule) && <div className="event-detail-copy">
        {event.details && <section><h2>{event.detailsTitle ?? "What to build"}</h2><ol>{event.details.map((detail) => <li key={detail}>{detail}</li>)}</ol></section>}
        {event.speaker && <section><h2>The speaker</h2><p>{event.speaker}</p></section>}
        {event.schedule && <section><h2>{Number(event.start.slice(11, 13)) < 12 ? "The morning" : "The evening"}</h2><dl className="event-schedule">{event.schedule.map((item) => <div key={item.time}><dt>{item.time}</dt><dd>{item.activity}</dd></div>)}</dl></section>}
      </div>}
      <Link className="event-back" href="/events">← Back to the calendar</Link>
    </article>
  </CoastalArt></BeachmagShell>;
}
