"use client";

import { leavePreview, useEditionPreview } from "@/lib/edition";

/** Shown while the Beach City edition is on as a preview (a ?vice=on link, like
 *  the one in the launch-day blog post), so a visitor isn't stuck in it for the
 *  rest of the tab. "Back" turns it off and drops ?vice=on from the address. */
export function VicePreviewBar() {
  if (useEditionPreview() !== "vice") return null;
  return (
    <div className="vice-preview-bar" role="region" aria-label="Beach City edition preview">
      <p>You&apos;re viewing the Beach City edition.</p>
      <button type="button" onClick={() => leavePreview("vice")}>
        Back to the regular site
      </button>
    </div>
  );
}
