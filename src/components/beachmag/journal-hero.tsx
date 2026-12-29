"use client";

import Image from "next/image";
import { preload } from "react-dom";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { ContentBoundary } from "@/components/coastal/live-content";
import { ClientStrip } from "./client-strip";
import { BeachFigure, artUrl } from "./beach-figure";
import { EditionButtons } from "./edition-buttons";
import { Ribbon } from "./ribbon";
import { SeeAll } from "./see-all";
import { pastEvents, upcomingEvents } from "./events";
import { useToday } from "./use-today";
import { EventRow } from "./event-row";
import { WithEventTitles } from "./event-titles";

type Entry = { title: string; excerpt: string; href: string; date?: number };

// Shown while Convex loads, or if the query fails.
const FALLBACK_ENTRY: Entry = {
  title: "A little world. A big rabbit hole.",
  excerpt: "Building the beach, one small detail at a time. Inside the 3D world behind this website.",
  href: "/blog",
};

const readableDate = (time: number) => {
  const d = new Date(time);
  return [d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-") + "-" + d.getFullYear();
};

function EntryView({ entry }: { entry: Entry }) {
  return (
    <article>
      <div className="label">LATEST ENTRY{entry.date ? ` / ${readableDate(entry.date)}` : ""}</div>
      <h2>{entry.title}</h2>
      <p className="copy">{entry.excerpt}</p>
      <Link href={entry.href}>{entry.date ? "Read the entry ↗" : "Explore the journal ↗"}</Link>
    </article>
  );
}

function LiveEntry() {
  const posts = useQuery(api.blogPosts.getAllPosts);
  const post = posts?.[0];
  return (
    <EntryView
      entry={post ? { title: post.title, excerpt: post.excerpt, href: `/blog/${post.slug}`, date: post.createdAt } : FALLBACK_ENTRY}
    />
  );
}

// The homepage hero: St. Augustine Beach from 3d-world. Sunlit is Chris's
// 11-19-2026 shot down the shore to the pier (1200x583); After dark is the
// 10-24-2026 framing at 9 PM.
const HERO = {
  day: "/hero/home-day-shore.webp",
  night: "/hero/home-night.webp",
  alt: "A 3D model of a Northeast Florida beach town: a white condo, beach cottages and the dune walkovers, with the pier and a sailboat down the shore",
};
const HERO_SIZES = "(max-width: 1240px) 92vw, 1120px";

const CHRISTMAS_HERO = {
  day: "/hero/christmas-day.webp",
  night: "/hero/christmas-night.webp",
  alt: "Christmas on the First Coast, with wreaths on beach cottages, a pier and a sailboat offshore",
};

export function JournalHero({ madeOn }: { madeOn: string }) {
  preload(artUrl("lifeguard-stand"), { as: "image", fetchPriority: "high" });
  const today = useToday(madeOn);
  const events = upcomingEvents(today, 2);
  // The last one that happened; a called-off event isn't somewhere he was.
  const past = pastEvents(today).filter((event) => !event.canceled).slice(0, 1);
  return (
    <>
      {/* The lifeguard stand from the beach drawing, faint behind the masthead. */}
      <BeachFigure name="lifeguard-stand" className="lifeguard-drawing" />
      {/* Hero copy from the beach site, in the design's masthead. */}
      <div className="top">
        <span>REACT, TYPESCRIPT &amp; RUST/WEBASSEMBLY | AI AUTOMATION | ENTERPRISE CMS &amp; WCAG ACCESSIBILITY</span>
        <EditionButtons />
      </div>
      <h1 className="mast">Senior web<br /><em>engineer.</em></h1>
      <div className="sub">
        <span>I consult, design, and develop web interfaces for businesses and government agencies.</span>
        <a href="#featured-projects">Explore my work ↘</a>
      </div>
      <div className="map-wrap">
        {/* Let the browser prioritize only the visible lazy still. An OS-only
            preload can fetch the wrong season or a theme overridden by the dial. */}
        {[HERO, CHRISTMAS_HERO].map((scene) => (
          <span key={scene.day} className={scene === HERO ? "regular-shore" : "christmas-shore"}>
            <Image className="map map-day" src={scene.day} alt={scene.alt} width={1520} height={739} sizes={HERO_SIZES} fetchPriority="high" />
            <Image className="map map-night" src={scene.night} alt={scene.alt} width={1520} height={739} sizes={HERO_SIZES} fetchPriority="high" />
          </span>
        ))}
        <span className="edge">JACKSONVILLE, FL • FIRST COAST FLORIDA</span>
        <Ribbon>Now on the First Coast.</Ribbon>
      </div>
      <div className="columns">
        <ContentBoundary fallback={<EntryView entry={FALLBACK_ENTRY} />}>
          <LiveEntry />
        </ContentBoundary>
        <aside className="events">
          <div className="events-head">
            <h2>See you out there.</h2>
            <SeeAll href="/events">See events</SeeAll>
          </div>
          {events.length ? (
            <WithEventTitles>{(titled) => titled(events).map((event) => (
              <EventRow event={event} key={event.slug} />
            ))}</WithEventTitles>
          ) : (
            <p className="events-empty">No events scheduled right now.</p>
          )}
          {past.length > 0 && <>
            <h3 className="events-past-heading">Past event</h3>
            <WithEventTitles>{(titled) => titled(past).map((event) => (
              <EventRow event={event} key={event.slug} />
            ))}</WithEventTitles>
          </>}
        </aside>
      </div>
      <ClientStrip />
    </>
  );
}
