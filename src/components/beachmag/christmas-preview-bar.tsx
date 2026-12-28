"use client";

import { useSyncExternalStore } from "react";

// The script in <head> (src/lib/christmas.ts) sets html.christmas before first
// paint; this only listens for the "Back" click below.
const listeners = new Set<() => void>();
const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
};
// On because someone opened a ?christmas=on link, not because of the date.
const getPreview = () => {
  try {
    return document.documentElement.classList.contains("christmas") && sessionStorage.getItem("christmas") === "on";
  } catch {
    return false;
  }
};
const getServerPreview = () => false;

/** Shown while Christmas is on as a preview (the ?christmas=on link in the
 *  "Christmas on the Beach" post), like the Beach City bar, so a visitor isn't
 *  stuck in it for the rest of the tab. "Back" turns it off and drops the
 *  ?christmas=on from the address. */
export function ChristmasPreviewBar() {
  const preview = useSyncExternalStore(subscribe, getPreview, getServerPreview);
  if (!preview) return null;
  return (
    <div className="christmas-preview-bar" role="region" aria-label="Christmas edition preview">
      <p>You&apos;re viewing the Christmas edition.</p>
      <button
        type="button"
        onClick={() => {
          document.documentElement.classList.remove("christmas");
          try {
            sessionStorage.setItem("christmas", "off");
          } catch {
            // Storage can be blocked; the class still flips for this page view.
          }
          const url = new URL(window.location.href);
          url.searchParams.delete("christmas");
          window.history.replaceState(window.history.state, "", url);
          for (const listener of listeners) listener();
        }}
      >
        Back to the regular site
      </button>
    </div>
  );
}
