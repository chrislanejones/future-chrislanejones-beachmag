"use client";

import { useSyncExternalStore } from "react";
import { NEW_YEAR_START, type Edition, type EditionSwitch, type SeasonalEdition } from "./edition-script";

// Client half of the editions. The <head> script (edition-script.ts) sets the
// class before first paint and does the deciding; this tells React about it and
// asks again when the date may have changed.
declare global {
  interface Window { beachEdition?: EditionSwitch }
}

const listeners = new Set<() => void>();
const midnight = new Set<() => void>();
const HOUR = 3_600_000;
/** How long after midnight still counts as being there for it. */
const MIDNIGHT_GRACE_MS = 10_000;

const getSnapshot = (): Edition => {
  const { classList } = document.documentElement;
  return classList.contains("vice") ? "vice" : classList.contains("christmas") ? "christmas" : classList.contains("newyear") ? "newyear" : "regular";
};
const getServerSnapshot = (): Edition => "regular";
const getPreview = (): SeasonalEdition | null => window.beachEdition?.preview() ?? null;
const getServerPreview = (): SeasonalEdition | null => null;

/** Asks the calendar again and tells everyone if the answer changed. */
function recheck() {
  const before = getSnapshot();
  const after = window.beachEdition?.resolve() ?? before;
  if (before === after) return;
  for (const listener of listeners) listener();
  const late = Date.now() - Date.parse(NEW_YEAR_START);
  if (after === "newyear" && !document.hidden && !getPreview() && late >= 0 && late < MIDNIGHT_GRACE_MS) {
    for (const play of midnight) play();
  }
}

// Every edition starts and ends on the hour, so one timer set for the next hour
// catches each boundary. A timer that fires a hair early just sets another.
let timer: ReturnType<typeof setTimeout> | undefined;
function tick() {
  // Taken before the check: if the hour turns during it, the next tick runs at once.
  const now = Date.now();
  const nextHour = now - (now % HOUR) + HOUR;
  recheck();
  timer = setTimeout(tick, Math.max(0, nextHour - Date.now()));
}
// A tab that was in the background, or a laptop that was asleep, catches up here.
const onReturn = () => {
  if (document.hidden) return;
  clearTimeout(timer);
  tick();
};

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (listeners.size === 1) {
    // Right away too, in case the hour turned between the <head> script and here.
    timer = setTimeout(tick, 0);
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size) return;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onReturn);
    window.removeEventListener("pageshow", onReturn);
  };
}

/** The edition the page is wearing ("regular" during the server render). */
export function useEdition(): Edition {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The edition being previewed through a ?name=on link, or null. */
export function useEditionPreview(): SeasonalEdition | null {
  return useSyncExternalStore(subscribe, getPreview, getServerPreview);
}

/** Turns an edition on or off for this tab, like ?name=on and ?name=off. */
export function setEdition(name: SeasonalEdition, mode: "on" | "off") {
  window.beachEdition?.set(name, mode);
  window.beachEdition?.resolve();
  for (const listener of listeners) listener();
}

/**
 * The way out of a preview. It goes back to the calendar, and hides the edition
 * only if the calendar would put it straight back, so leaving a New Year preview
 * in December doesn't also cancel New Year in that tab.
 */
export function leavePreview(name: SeasonalEdition) {
  window.beachEdition?.set(name, "auto");
  const back = window.beachEdition?.calendar() === name;
  if (back) window.beachEdition?.set(name, "off");
  window.beachEdition?.resolve();
  const url = new URL(window.location.href);
  url.searchParams.delete(name);
  window.history.replaceState(window.history.state, "", url);
  for (const listener of listeners) listener();
}

/** Calls `play` if New Year begins by the clock while this page is open and visible. */
export function onNewYearMidnight(play: () => void) {
  midnight.add(play);
  return () => { midnight.delete(play); };
}
