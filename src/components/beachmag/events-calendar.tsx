"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { EditionButtons } from "./edition-buttons";
import { calendarEvents, eventHref, eventTitle, laterEvents, pastEvents, todayEvents } from "./events";
import { useToday } from "./use-today";
import { WithEventTitles, type Titled } from "./event-titles";
import { EventRow } from "./event-row";
import { ScenePolaroid } from "./interior-parts";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PAST_PER_PAGE = 6;
const WEEKDAYS = [
  { short: "S", long: "Sunday" },
  { short: "M", long: "Monday" },
  { short: "T", long: "Tuesday" },
  { short: "W", long: "Wednesday" },
  { short: "T", long: "Thursday" },
  { short: "F", long: "Friday" },
  { short: "S", long: "Saturday" },
];

type Upcoming = ReturnType<typeof calendarEvents>[number];

/** Weeks of a month as rows of day numbers, with null for the blanks around them. */
function monthWeeks(year: number, month: number) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

function Month({ year, month, today, events }: { year: number; month: number; today: string; events: Upcoming[] }) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  return (
    <table className="calendar-month">
      <caption className="sr-only">{MONTH_NAMES[month]} {year}</caption>
      <thead>
        <tr>
          {WEEKDAYS.map((day) => (
            <th scope="col" key={day.long}><abbr title={day.long}>{day.short}</abbr></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(year, month).map((week, row) => (
          <tr key={row}>
            {week.map((day, column) => {
              if (!day) return <td key={column} className="calendar-blank" />;
              const date = prefix + String(day).padStart(2, "0");
              const onDay = events.filter((event) => event.start.startsWith(date));
              const classes = [
                onDay.length && "has-event",
                onDay.some((event) => event.secret) && "is-secret",
                date === today && "is-today",
              ].filter(Boolean).join(" ");
              return (
                <td key={column} className={classes || undefined}>
                  <time dateTime={date}>{day}</time>
                  {onDay.map((event) => (
                    <Link key={event.slug} href={eventHref(event)} aria-label={eventTitle(event)} title={eventTitle(event)}>{event.name}</Link>
                  ))}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MiniMonth({ year, month, selected, today, events, onSelect }: {
  year: number; month: number; selected: boolean; today: string; events: Upcoming[]; onSelect: () => void;
}) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const monthEvents = events.filter((event) => event.start.startsWith(prefix));
  const cells = monthWeeks(year, month).flat();
  while (cells.length < 42) cells.push(null);
  return (
    <div className="calendar-mini" data-selected={selected}>
      <button type="button" className="calendar-mini-title" aria-pressed={selected}
        aria-label={`${MONTH_NAMES[month]} ${year}, ${monthEvents.length} ${monthEvents.length === 1 ? "event" : "events"}`}
        aria-controls="selected-month" onClick={onSelect}>{MONTH_NAMES[month]}</button>
      <span className="calendar-mini-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => <span key={day.long}>{day.short}</span>)}
      </span>
      <span className="calendar-mini-days" aria-hidden="true">
        {cells.map((day, index) => {
          const date = day ? prefix + String(day).padStart(2, "0") : "";
          const onDay = day ? monthEvents.filter((event) => event.start.startsWith(date)) : [];
          return <span key={index} data-date={date || undefined}
            className={["calendar-mini-day", !day && "is-blank", day && onDay.length && "has-event", date === today && "is-today"].filter(Boolean).join(" ")}
            title={day ? `${MONTH_NAMES[month]} ${day}${onDay.length ? `: ${onDay.map(eventTitle).join("; ")}` : ""}` : undefined}>{day}</span>;
        })}
      </span>
    </div>
  );
}

function EventList({ events }: { events: Upcoming[] }) {
  return events.map((event) => <EventRow event={event} key={event.slug} />);
}

// Every month from January 2026 through the current/last event year is reachable.
// Open on the current month, with the upcoming list beside it.
export function EventsCalendar({ madeOn }: { madeOn: string }) {
  const today = useToday(madeOn);
  return <WithEventTitles>{(titled) => <CalendarBody titled={titled} today={today} />}</WithEventTitles>;
}

function CalendarBody({ titled, today }: { titled: Titled; today: string }) {
  const thisYear = Number(today.slice(0, 4));
  // This month, until they turn the page.
  const [turnedTo, setShown] = useState<number | null>(null);
  const shown = turnedTo ?? Math.max(0, (thisYear - 2026) * 12 + Number(today.slice(5, 7)) - 1);
  const onToday = titled(todayEvents(today));
  const events = titled(laterEvents(today));
  const archive = titled(pastEvents(today));
  const [pastPage, setPastPage] = useState(0);
  const pastPages = Math.max(1, Math.ceil(archive.length / PAST_PER_PAGE));
  const page = Math.min(pastPage, pastPages - 1);
  const allEvents = titled(calendarEvents());
  const last = allEvents.at(-1);
  const detail = useRef<HTMLElement>(null);
  const endYear = Math.max(2026, thisYear, Number(last?.start.slice(0, 4) ?? 2026));
  const end = new Date(endYear, 11, 1);
  const months: { year: number; month: number }[] = [];
  const cursor = new Date(2026, 0, 1);
  while (cursor <= end) {
    months.push({ year: cursor.getFullYear(), month: cursor.getMonth() });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  const current = months[Math.min(shown, months.length - 1)];

  return (
    <>
      {/* Same top row as home: the label on the left, the Sunlit / After dark knob on the right. */}
      <div className="top">
        <span>EVENTS / WHERE I&apos;LL BE · JACKSONVILLE, FL · FIRST COAST FLORIDA</span>
        <EditionButtons />
      </div>
      {/* The page's 3D scene in the same taped polaroid, and at the same size, as /projects. */}
      <div className="events-hero">
        <h1 className="mast">See you<br /><em>out there.</em></h1>
        <ScenePolaroid path="/events" caption={<>See you on the rooftop. <span aria-hidden="true">↙</span></>} />
      </div>
      <div className="sub">
        <span>Meetups, coworking mornings and the odd conference around Northeast Florida. Come say hi.</span>
        <Link href="/conferences">Past conferences ↗</Link>
      </div>
      <div className="columns events-calendar">
        <article id="selected-month" ref={detail} tabIndex={-1} aria-label="Selected month calendar">
          <div className="label">THE CALENDAR</div>
          {/* One month at a time; the silver keys turn the page. */}
          <div className="calendar-head">
            <p className="calendar-title" aria-live="polite">{MONTH_NAMES[current.month]} <span>{current.year}</span></p>
            <div className="client-controls">
              <button type="button" aria-label="Previous month" disabled={shown === 0} onClick={() => setShown(shown - 1)}>←</button>
              <button type="button" aria-label="Next month" disabled={shown >= months.length - 1} onClick={() => setShown(shown + 1)}>→</button>
            </div>
          </div>
          <Month year={current.year} month={current.month} today={today} events={allEvents} />

          <section className="calendar-year" aria-label={`${current.year} year overview`}>
            <div className="calendar-year-head">
              <h2>{current.year}<span> / THE YEAR AT A GLANCE</span></h2>
              <div className="client-controls">
                <button type="button" aria-label="Previous year" disabled={current.year === 2026} onClick={() => setShown(shown - 12)}>←</button>
                <button type="button" aria-label="Next year" disabled={current.year === endYear} onClick={() => setShown(shown + 12)}>→</button>
              </div>
            </div>
            <p className="calendar-legend"><span className="calendar-event-dot" aria-hidden="true" /> An event on that day. Choose a month to explore.</p>
            <div className="calendar-year-grid">
              {MONTH_NAMES.map((name, month) => <MiniMonth key={name} year={current.year} month={month}
                selected={month === current.month} today={today} events={allEvents}
                onSelect={() => {
                  setShown((current.year - 2026) * 12 + month);
                  detail.current?.focus({ preventScroll: true });
                  detail.current?.scrollIntoView({ block: "start", behavior: "instant" });
                }} />)}
            </div>
          </section>
        </article>
        <aside className="events">
          <h2>Today.</h2>
          {onToday.length ? <EventList events={onToday} /> : <p className="copy">Nothing on today.</p>}
          <h2 className="events-later-heading">Coming up.</h2>
          {events.length ? <EventList events={events} /> : (
            <p className="copy">No events scheduled right now.</p>
          )}
          <h2 className="events-later-heading" id="past-events">Past Events</h2>
          {archive.length ? <EventList events={archive.slice(page * PAST_PER_PAGE, (page + 1) * PAST_PER_PAGE)} /> : (
            <p className="copy">No past events listed yet.</p>
          )}
          {/* Six at a time, newest first; the same silver keys as the calendar. */}
          {pastPages > 1 && <div className="events-pager">
            <p aria-live="polite">Page {page + 1} of {pastPages}</p>
            <div className="client-controls">
              <button type="button" aria-label="Newer past events" disabled={page === 0} onClick={() => setPastPage(page - 1)}>←</button>
              <button type="button" aria-label="Older past events" disabled={page >= pastPages - 1} onClick={() => setPastPage(page + 1)}>→</button>
            </div>
          </div>}
        </aside>
      </div>
    </>
  );
}
