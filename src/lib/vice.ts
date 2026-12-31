"use client";

import { setEdition, useEdition } from "./edition";

// The Beach City edition, code name "vice", as a yes or no. The dates are in
// vice-day.ts; what turns every edition on and off is edition.ts.

/** True while the Beach City edition is on (always false during the server render). */
export function useVice(): boolean {
  return useEdition() === "vice";
}

/** Turns the Beach City edition on or off for this tab, like ?vice=on / ?vice=off. */
export function setVice(on: boolean) {
  setEdition("vice", on ? "on" : "off");
}
