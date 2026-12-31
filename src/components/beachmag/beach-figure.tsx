import { ChristmasLights, TowerTrim } from "./christmas-lights";
import { NewYearStand, PartyHat, type BoardText } from "./new-year-art";
import type { CSSProperties } from "react";

export type BeachFigureName = "beach-girl" | "lifeguard-stand" | "surfer-guy" | "broken-surfboard";

// Bump when the files in public/art change, so browsers fetch the new ones.
const ART_VERSION = "5";

/** The file behind a figure, with its cache-busting version. */
export const artUrl = (name: BeachFigureName) => `/art/${name}.webp?v=${ART_VERSION}`;

/**
 * A figure cut from the beach line drawing (public/art): the file's alpha is
 * the ink, painted in whatever color the parent sets, the way the client
 * logos are. Decoration only, so screen readers skip it.
 * Styles: shell.css (.beach-figure).
 */
// The Santa hat's pom-pom, in the hat's own units.
const PUFF = "M12-7.3Q12.5-8.6 13.8-8.2Q15-9.1 16-8.1Q17.6-8 17.6-6.5Q18.7-5.2 17.6-4Q17.6-2.6 16-2.4Q14.9-1.3 13.7-2.2Q12.1-1.9 11.7-3.4Q10.4-4.2 11.1-5.5Q10.8-6.9 12-7.3Z";

export function BeachFigure({ name, className = "", board = "2027" }: { name: BeachFigureName; className?: string; /** The stand's New Year flip board. */ board?: BoardText }) {
  return (
    <span
      className={`beach-figure ${name} ${className}`.trim()}
      aria-hidden="true"
      style={{ "--art": `url("${artUrl(name)}")` } as CSSProperties}
    >
      {name !== "broken-surfboard" && (
        <svg className="holiday-trim" viewBox={name === "lifeguard-stand" ? "0 0 162 180" : "0 0 123 180"} preserveAspectRatio="xMidYMax meet">
          {name === "lifeguard-stand" ? (
            <>
              <TowerTrim />
              <ChristmasLights points={[[23,45],[31,45],[39,44],[47,43],[55,42],[63,41],[71,42],[79,43],[87,44],[95,45],[103,45],[113,43]]} />
              <g className="newyear-lights">
                {/* Along the top rail, then down the stairs. */}
                <ChristmasLights points={[[14,73],[24,72],[34,70],[44,69],[56,67],[68,69],[80,70],[92,71],[103,72],[114,73]]} />
                <ChristmasLights points={[[117,87],[124,94],[131,101],[138,108]]} />
              </g>
              <NewYearStand board={board} />
            </>
          ) : (
            <g transform={name === "beach-girl" ? "translate(60 7) rotate(-14)" : "translate(53.3 7.8) rotate(4) scale(.90 1)"}
              fill="none" stroke="currentColor" strokeWidth=".65" strokeLinecap="round" strokeLinejoin="round">
              {/* The hat's tip runs into the see-through puff, so it's masked off
                  inside it. Same id on every figure: the mask is in the hat's own
                  units, so whichever copy the page resolves to is identical. */}
              <PartyHat />
              <g className="santa-hat">
              <mask id="santa-puff-cut" maskUnits="userSpaceOnUse" x="-20" y="-20" width="45" height="30">
                <rect x="-20" y="-20" width="45" height="30" fill="white" stroke="none" />
                <path d={PUFF} fill="black" stroke="black" strokeWidth=".65" />
              </mask>
              <g mask="url(#santa-puff-cut)">
                <path className="hat-crown" d="M-11-1C-10-6-8-13-3-15C2-17 8-11 14-7L12-5C9-6 7-8 5-8Q9-6 10-1" />
                <path d="M-11-1Q-1-4 10-1Q11 0 10 3Q0 1-12 4Q-13 1-11-1Z" />
              </g>
              <path className="hat-puff" d={PUFF} />
              </g>
            </g>
          )}
        </svg>
      )}
    </span>
  );
}
