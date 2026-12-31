"use client";

import { leavePreview, useEditionPreview } from "@/lib/edition";

const NAMES = { vice: "Beach City", christmas: "Christmas", newyear: "New Year" };

/** Shown while Christmas or New Year is on as a preview (a ?christmas=on link,
 *  like the one in the "Christmas on the Beach" post, or ?newyear=on), so a
 *  visitor isn't stuck in it for the rest of the tab. "Back" returns to the
 *  calendar and drops the preview from the address. Beach City has its own bar
 *  in its own colors (vice-preview-bar.tsx). */
export function SeasonPreviewBar() {
  const preview = useEditionPreview();
  if (!preview || preview === "vice") return null;
  const name = NAMES[preview];
  return (
    <div className="season-preview-bar" role="region" aria-label={`${name} edition preview`}>
      <p>You&apos;re viewing the {name} edition.</p>
      <button type="button" onClick={() => leavePreview(preview)}>
        Back to the regular site
      </button>
    </div>
  );
}
