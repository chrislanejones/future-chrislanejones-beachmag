// Events Chris is going to. Add one entry per event: the homepage shows the
// next three under "See you out there.", and /events puts them all on a
// calendar. Past events stay in the calendar and archive, but leave the homepage.
// `start` and `end` are local Eastern time in ISO form, without an offset.
export type HomeEvent = {
  slug: string;
  start: string;
  end?: string;
  /** This event's own title. For a recurring meetup it's that month's episode. */
  name: string;
  /** The recurring meetup it belongs to, like "AI Connect Jax". Shown as a small label above `name`. */
  series?: string;
  place: string;
  venue?: string;
  description: string;
  details?: string[];
  organizer?: string;
  speaker?: string;
  schedule?: { time: string; activity: string }[];
  note?: string;
  url?: string;
  /** Not announced yet: shown in its own color, with no details. */
  secret?: boolean;
  /** Called off: a red rubber stamp over its photo, and struck through in the lists. */
  canceled?: boolean;
  /** An online event: no Maps link, and search engines see it as online. */
  online?: boolean;
  /** The heading over `details`. Defaults to "What to build" (hackathons). */
  detailsTitle?: string;
  /** The text on the `url` link. Defaults to "Event website / RSVP". */
  urlLabel?: string;
  /** A photo from public/, shown when the admin has no photos for this event. */
  photo?: { src: string; alt: string; caption?: string };
  /** Short labels shown on the event page, like the part of Jacksonville it's in ("Bayard"). */
  tags?: string[];
};

// The outside of DOS Coffee & Wine, for every St. Augustine cowork morning there.
const DOS_COFFEE_PHOTO = {
  src: "/events/dos-coffee-st-augustine.jpg",
  alt: "DOS Coffee & Wine in St. Augustine, with palm trees and its roadside sign",
  caption: "Dos Coffee & Wine · St. Augustine",
};

export const HOME_EVENTS: HomeEvent[] = [
  {
    slug: "cscmp-no-pressure-coffee-2026-12-18",
    start: "2026-12-18T07:30",
    end: "2026-12-18T09:30",
    series: "CSCMP Jacksonville Roundtable",
    name: "No Pressure Coffee",
    place: "Bitty & Beau's Coffee · San Marco · 7:30–9:30 AM ET",
    venue: "Bitty & Beau's Coffee, 1965 San Marco Blvd, Jacksonville, FL",
    description: "No Pressure Coffee is CSCMP Jacksonville's signature monthly networking event designed to connect supply chain, logistics, transportation, and operations professionals in a relaxed and welcoming environment. There are no presentations, sales pitches, or formal agendas, just great coffee and meaningful conversations with industry peers.",
    organizer: "CSCMP Jacksonville Roundtable · Contact: Mckenzie Ogburn, RT OFF",
    url: "https://cscmp.org/CSCMP/Roundtables/CSCMP/Roundtables/Event-List.aspx",
    tags: ["San Marco"],
  },
  {
    slug: "roundtable-event-2026-11-20",
    start: "2026-11-20T07:30",
    end: "2026-11-20T09:30",
    series: "CSCMP Jacksonville Roundtable",
    name: "No Pressure Coffee",
    place: "Bitty & Beau's Coffee · San Marco · 7:30–9:30 AM ET",
    venue: "Bitty & Beau's Coffee, 1965 San Marco Blvd, Jacksonville, FL 32207",
    description: "Friday morning coffee with the CSCMP Jacksonville Roundtable at Bitty & Beau's in San Marco. Supply chain, logistics, transportation and operations people, no agenda, just conversation. The place was packed before 9, which is a good sign for a 7:30 AM start on a Friday.",
    organizer: "CSCMP Jacksonville Roundtable",
    url: "https://cscmp.org/CSCMP/Roundtables/CSCMP/Roundtables/Event-List.aspx",
    tags: ["San Marco"],
  },
  {
    slug: "buildweek-jacksonville-kickoff-2026-10-19",
    start: "2026-10-19T17:30",
    end: "2026-10-19T19:30",
    name: "BuildWeek //02 Jacksonville Kickoff",
    place: "Overkill Gaming · Jacksonville Beach, FL · 5:30–7:30 PM ET",
    venue: "Overkill Gaming, 1250 Shetter Ave. STE 4, Jacksonville Beach, FL",
    description: "BuildWeek Jacksonville was epic. Night one brought builders together to find collaborators, join a project, or take part in the community build with Kady Yellow. A free event for builders ready to compete, with experts available to help begin planning.",
    organizer: "The Code Alliance Incubator · Hosted by Lucas W. and Brendan L.",
    details: [
      "Bring your idea: an invention, product, or something you can build and demo.",
      "Community Mission Track: build for Kady Yellow.",
      "Enhancement: meaningfully modify an existing physical or software product that can be demoed on Proof Night.",
    ],
    url: "https://buildweek.net",
    tags: ["Jax Beach"],
  },
  {
    slug: "ai-connect-inpatient-critical-care-2026-10-20",
    start: "2026-10-20T17:30",
    end: "2026-10-20T19:00",
    series: "AI Connect Jax",
    name: "Transforming Inpatient & Critical Care with Intelligent Technology",
    place: "Legacy Ale Works · Jacksonville, FL · 5:30–7 PM ET",
    venue: "Legacy Ale Works, 14965 Old St Augustine Rd Ste 129-130, Jacksonville, FL 32258",
    description: "Spent Tuesday evening at AI Connect Jax listening to Dr. Dileep Raman, co-founder of Cloudphysician, discuss how AI, computer vision, and ambient intelligence are being used in inpatient and critical care.",
    organizer: "Jennifer Robertson of The King Tide Foundation",
    speaker: "Dr. Dileep Raman, Co-Founder and Chief of Healthcare, Cloudphysician",
    tags: ["Bayard"],
    url: "https://www.meetup.com/aiconnect/events/316583681/",
    schedule: [
      { time: "5:30–6 PM", activity: "Socializing & beers" },
      { time: "6–6:45 PM", activity: "Presentation" },
      { time: "6:45–7 PM", activity: "Q&A" },
    ],
  },
  {
    slug: "buildweek-proof-night-2026-10-26",
    start: "2026-10-26T17:30",
    end: "2026-10-26T20:00",
    name: "BuildWeek //02 Proof Night: Live Demos and Winners",
    place: "1250 Shetter Ave · Jacksonville Beach, FL 32250 · 5:30–8 PM ET · Free, RSVP required",
    venue: "1250 Shetter Ave, Jacksonville Beach, FL 32250",
    description: "Monday night was Proof Night at a maker shop: graffiti on every wall, a honeycomb of lights on the ceiling, and a chrome robot parked by the stage like it was waiting for its turn to pitch. People got up in front of a packed room and showed what they'd built, live, on a big screen, which is the bravest way to demo anything. \"Proof\" is the right word for it. A slide can say whatever you want. A working app in front of a full room has to actually work.",
    organizer: "The Code Alliance Incubator",
    note: "The Meetup header lists 5:30–7:30 PM and its description lists 6–8 PM. This calendar uses 5:30–8 PM to cover both.",
    url: "https://www.meetup.com/the-code-alliance-incubator/events/316841340/",
    tags: ["Jax Beach"],
  },
  {
    slug: "jitc-breakfast-meeting-2026-10-27",
    start: "2026-10-27T07:30",
    end: "2026-10-27T09:30",
    name: "Jacksonville IT Council (JITC) Breakfast Meeting",
    place: "Keiser University · Jacksonville, FL · 7:30–9:30 AM ET",
    venue: "Keiser University, 6430 Southpoint Parkway, Jacksonville, FL 32216",
    description: "Tuesday morning was the Jacksonville IT Council breakfast: drop ceiling, projector, coffee in hand, about as far from the night before's lighting as you can get. Two talks stuck with me. One was about renting event space at VyStar Ballpark, home of the Jumbo Shrimp, a team named after an oxymoron and somehow better for it. The other came from the team at Phoenix Sky Harbor airport. They count people walking up to security on the camera feeds, then feed those counts to a model that predicts how many passengers are coming, so the lanes are open before the line reaches the parking garage. That's machine learning you can explain to anyone stuck in that line: count the people, guess the rush, open the lanes.",
    organizer: "Jacksonville IT Council (JITC), with the JAX Chamber",
    speaker: "Jorge A. Sefair, Ph.D., Associate Professor, Industrial and Systems Engineering, University of Florida",
    schedule: [
      { time: "7:30 AM", activity: "Registration, networking & breakfast" },
      { time: "8 AM", activity: "Presenting sponsor and keynote" },
      { time: "9:30 AM", activity: "Meeting adjourns" },
    ],
    details: [
      "Free for JITC members, $10 for Chamber members, $12 for non-Chamber members.",
      "Register on the JAX Chamber IT Council page.",
    ],
    detailsTitle: "Getting in",
    url: "https://jacksonvilleitcouncil.com/about-jitc/#meetings",
    tags: ["Southside"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-10-29",
    photo: DOS_COFFEE_PHOTO,
    start: "2026-10-29T09:00",
    name: "Saint Augustine Cowork and Coffee",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM · I'm hosting",
    venue: "Dos Coffee & Wine, St. Augustine, FL",
    description: "A coworking and coffee morning in St. Augustine, hosted by Chris Lane Jones.",
    organizer: "Chris Lane Jones",
    tags: ["St. Aug"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-11-05",
    photo: DOS_COFFEE_PHOTO,
    start: "2026-11-05T09:00",
    end: "2026-11-05T12:00",
    name: "Saint Augustine Cowork and Coffee [DOS Coffee]",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM–noon ET",
    venue: "Dos Coffee & Wine, 300 San Marco Ave, St. Augustine, FL",
    description: "I joined Jax Code And Coffee at DOS Coffee for a morning of coworking with other developers. Bring your normal work or a project, ask questions, network, and learn together.",
    organizer: "Jax Code And Coffee · Hosted by Micah W.",
    note: "Meets every Thursday, 9 AM–noon Eastern, through December 17, 2026.",
    tags: ["St. Aug"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-11-12",
    photo: DOS_COFFEE_PHOTO,
    start: "2026-11-12T09:00",
    end: "2026-11-12T12:00",
    name: "Saint Augustine Cowork and Coffee [DOS Coffee]",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM–noon ET",
    venue: "Dos Coffee & Wine, 300 San Marco Ave, St. Augustine, FL",
    description: "I joined Jax Code And Coffee at DOS Coffee for a morning of coworking with other developers. Bring your normal work or a project, ask questions, network, and learn together.",
    organizer: "Jax Code And Coffee · Hosted by Micah W.",
    note: "Meets every Thursday, 9 AM–noon Eastern, through December 17, 2026.",
    tags: ["St. Aug"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-12-03",
    canceled: true,
    photo: DOS_COFFEE_PHOTO,
    start: "2026-12-03T09:00",
    end: "2026-12-03T12:00",
    name: "Saint Augustine Cowork and Coffee [DOS Coffee]",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM–noon ET",
    venue: "Dos Coffee & Wine, 300 San Marco Ave, St. Augustine, FL",
    description: "Coworking with Jax Code And Coffee at DOS Coffee: a morning with other developers. Bring your normal work or a project, ask questions, network, and learn together.",
    organizer: "Jax Code And Coffee · Hosted by Micah W.",
    note: "Meets every Thursday, 9 AM–noon Eastern, through December 17, 2026.",
    tags: ["St. Aug"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-12-10",
    photo: DOS_COFFEE_PHOTO,
    start: "2026-12-10T09:00",
    end: "2026-12-10T12:00",
    name: "Saint Augustine Cowork and Coffee [DOS Coffee]",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM–noon ET",
    venue: "Dos Coffee & Wine, 300 San Marco Ave, St. Augustine, FL",
    description: "Coworking with Jax Code And Coffee at DOS Coffee: a morning with other developers. Bring your normal work or a project, ask questions, network, and learn together.",
    organizer: "Jax Code And Coffee · Hosted by Micah W.",
    note: "Meets every Thursday, 9 AM–noon Eastern, through December 17, 2026.",
    url: "https://www.meetup.com/jax-code-and-coffee/events/317513450/",
    tags: ["St. Aug"],
  },
  {
    slug: "st-augustine-cowork-coffee-2026-12-17",
    photo: DOS_COFFEE_PHOTO,
    start: "2026-12-17T09:00",
    end: "2026-12-17T12:00",
    name: "Saint Augustine Cowork and Coffee [DOS Coffee]",
    place: "Dos Coffee & Wine · St. Augustine · 9 AM–noon ET",
    venue: "Dos Coffee & Wine, 300 San Marco Ave, St. Augustine, FL",
    description: "Coworking with Jax Code And Coffee at DOS Coffee: a morning with other developers. Bring your normal work or a project, ask questions, network, and learn together.",
    organizer: "Jax Code And Coffee · Hosted by Micah W.",
    note: "The last Thursday on the schedule for now: the St. Augustine mornings run through December 17, 2026.",
    url: "https://www.meetup.com/jax-code-and-coffee/events/317605870/",
    tags: ["St. Aug"],
  },
  {
    slug: "tech-on-tap-tech-the-halls-2026-12-10",
    start: "2026-12-10T17:30",
    end: "2026-12-10T19:30",
    series: "Tech on Tap",
    name: "Tech the Halls!",
    place: "Veterans United Craft Brewery · Jacksonville, FL · 5:30–7:30 PM ET",
    venue: "Veterans United Craft Brewery, 8999 Western Way, Jacksonville, FL 32256",
    description: "The last Tech on Tap of the year, and it's an ugly sweater night. Tech on Tap is Robert Half's casual meetup for Jacksonville's IT people: no pitches, no pressure, just a beer and good conversation. This one is also a toy drive with (FL)NUG, the Florida Networking Users Group, for Dreams Come True of Jacksonville.",
    details: [
      "Wear your ugliest holiday sweater. The ones that light up count double.",
      "Bring a toy for the drive. Dreams Come True grants the dreams of local kids with life-threatening illnesses.",
      "Teen gifts are always the biggest need: earbuds, headphones, portable chargers, Instax-style cameras, bedding.",
    ],
    detailsTitle: "Before you go",
    organizer: "Robert Half Technology · with (FL)NUG",
    url: "https://www.meetup.com/techontapjax/events/317052321/",
    urlLabel: "RSVP on Meetup",
    tags: ["Southside"],
  },
  {
    slug: "jaxjug-ai-agents-tools-mcp-2026-11-02",
    start: "2026-11-02T18:00",
    end: "2026-11-02T19:30",
    series: "JaxJUG",
    name: "Next-level AI Concepts for Devs: Agents, Tools, and MCP",
    place: "Interactive Resources · Jacksonville, FL · 6–7:30 PM ET · Hybrid",
    venue: "Interactive Resources LLC, 4901 Belfort Rd #130, Jacksonville, FL 32256",
    description: "Jennifer Reif, a Developer Advocate at Neo4j, covers AI agents, tool integrations, and MCP with code and demos at the Jacksonville Java User Group.",
    organizer: "Jacksonville Java User Group (JaxJUG) · Hosted by Eyal Wirsansky",
    speaker: "Jennifer Reif, Developer Advocate, Neo4j",
    note: "Hybrid: join online at 6:30 PM at meetn.com/eyalscommunity.",
    url: "https://www.meetup.com/jacksonville-java-user-group-jaxjug/events/316919468/",
  },
  {
    slug: "ai-connect-signals-closed-loops-2026-11-10",
    start: "2026-11-10T17:30",
    end: "2026-11-10T19:00",
    series: "AI Connect Jax",
    name: "From Signals to Closed Loops: Building an AI Agent That Actually Fixes Your Data",
    place: "Legacy Ale Works · Jacksonville, FL · 5:30–7 PM ET",
    venue: "Legacy Ale Works, 14965 Old St. Augustine Rd., Ste 129, Jacksonville, FL 32258",
    description: "Daniel Fox, Technical Principal at Snowflake, gives a live demo: take a built-in Snowflake measurement and reporting feature, put an AI agent on top, and go from alerts that just sit there to a system that understands the problem, decides what to do and fixes it. AI Connect meets a week early in November.",
    organizer: "Jennifer Robertson of The King Tide Foundation",
    speaker: "Daniel Fox, Technical Principal, Snowflake. Before Snowflake he spent nine years at Fanatics building enterprise data products and agentic workflows.",
    tags: ["Bayard"],
    url: "https://www.meetup.com/aiconnect/events/316373251/",
  },
  {
    slug: "guidance-counselor-2-0-2026-12-08",
    start: "2026-12-08T10:15",
    end: "2026-12-08T11:30",
    name: "Guidance Counselor 2.0 x Chris & Taylor",
    place: "Online · LinkedIn Live · 10:15–11:30 AM ET",
    venue: "Online, live on LinkedIn",
    online: true,
    description: "I'm a guest on Taylor Desseyn's Guidance Counselor 2.0, a live show for the Torc community. We're talking about what job hunting looks like for developers right now, with AI changing everything: what's working, what isn't, and how to stand out when everyone has the same AI tools.",
    details: [
      "Job hunting as a developer right now. I just moved back to Jacksonville after nine years in Virginia, so I'm in the middle of it myself.",
      "Government tech. I spent the last few years building websites and internal tools for Virginia's state IT agency, a corner of the industry a lot of developers skip.",
      "Side projects as a way to meet people: Image Horse, a photo editor built with React, Rust and WebAssembly, and a 3D golf game where the Beach Blvd dinosaur plays the 17th at Sawgrass.",
    ],
    detailsTitle: "What we're talking about",
    organizer: "Taylor Desseyn · Torc",
    note: "No stream link yet. It'll go up on Taylor's LinkedIn.",
    url: "https://www.linkedin.com/in/taylordesseyn/",
    urlLabel: "Taylor Desseyn on LinkedIn",
    tags: ["Online"],
  },
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const eventHref = (event: Pick<HomeEvent, "slug">) => `/events/${event.slug}`;
/** Titles saved in the admin (Convex `eventTitles`): one row per event, all optional. */
export type EventTitles = { eventSlug: string; series: string; name: string };

/**
 * The code's events with any admin titles laid over them. A row replaces both
 * `series` ("" = no series) and `name`; everything else comes from the code.
 */
export function applyTitles<T extends Pick<HomeEvent, "slug" | "name" | "series">>(events: T[], rows: EventTitles[] | null | undefined): T[] {
  if (!rows?.length) return events;
  const bySlug = new Map(rows.map((row) => [row.eventSlug, row]));
  return events.map((event) => {
    const row = bySlug.get(event.slug);
    return row ? { ...event, name: row.name, series: row.series || undefined } : event;
  });
}

/** The full title for tabs, search and screen readers: "Series: Episode". */
export const eventTitle = (event: Pick<HomeEvent, "name" | "series">) =>
  event.series ? `${event.series}: ${event.name}` : event.name;
export const findEvent = (slug: string) => HOME_EVENTS.find((event) => event.slug === slug);

export function calendarEvents() {
  return [...HOME_EVENTS].sort((a, b) => a.start.localeCompare(b.start)).map((event) => ({
    ...event,
    month: MONTHS[Number(event.start.slice(5, 7)) - 1],
    day: event.start.slice(8, 10),
  }));
}

/** `now` as YYYY-MM-DD in local time, to compare with `start`. */
export const localDay = (now: Date) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

/** The next events still ahead of `now`, soonest first, with the date split for the design's tile. */
export function upcomingEvents(now: Date, limit = 3) {
  const today = localDay(now);
  return calendarEvents().filter((event) => event.start.slice(0, 10) >= today).slice(0, limit);
}

/** Events that start on `now`'s day, earliest first. */
export function todayEvents(now: Date) {
  const today = localDay(now);
  return calendarEvents().filter((event) => event.start.slice(0, 10) === today);
}

/** Events on a later day than `now`, soonest first (today's sit in their own list on /events). */
export function laterEvents(now: Date) {
  const today = localDay(now);
  return calendarEvents().filter((event) => event.start.slice(0, 10) > today);
}

export function pastEvents(now: Date) {
  return calendarEvents().filter((event) => event.start.slice(0, 10) < localDay(now)).reverse();
}
