"use client";

import { useState } from "react";
import { PAGE_COLORS } from "@/data/design-system";
import type { IdeaId } from "@/data/design-theory";
import { contrastRatio } from "@/lib/color-contrast";

const color = (token: string) => PAGE_COLORS.find((entry) => entry.token === token)!;
const PAIRS = [["ink", "paper"], ["ink", "sheet"], ["accent", "paper"], ["accent", "sheet"]] as const;
const SAMPLE = "The tide comes in twice a day whether or not anybody finished the castle, and the bucket always ends up in somebody else's yard, and by Sunday there's a new castle about ten feet to the left of the old one, with a better moat.";

function PressKey() {
  const [count, setCount] = useState(0);
  return (
    <div className="dt-demo dt-demo--press">
      <button type="button" className="radio-key" onClick={() => setCount(count + 1)}>Press me</button>
      <span aria-live="polite">{count === 0 ? "Go on." : `Pressed ${count} ${count === 1 ? "time" : "times"}.`}</span>
    </div>
  );
}

function Targets() {
  const [hit, setHit] = useState("");
  return (
    <div className="dt-demo dt-demo--targets">
      <button type="button" className="dt-target" onClick={() => setHit("Got the big one.")}>Big</button>
      <button type="button" className="dt-target dt-target--small" aria-label="Small" onClick={() => setHit("Got the little one. Nice aim.")} />
      <span aria-live="polite">{hit}</span>
    </div>
  );
}

/** One small picture per idea, drawn with the site's own colors and type. */
export function IdeaDemo({ id }: { id: IdeaId }) {
  switch (id) {
    case "quiet":
      return (
        <div className="dt-demo dt-demo--split" role="img" aria-label="A bar split 60 percent paper, 30 percent ink and 10 percent accent">
          <span>60</span><span>30</span><span>10</span>
        </div>
      );
    case "one-loud":
      return (
        <div className="dt-demo dt-demo--dots" role="img" aria-label="Eleven dots in a row, and one of them is the accent color">
          {Array.from({ length: 11 }, (_, i) => <i key={i} />)}
        </div>
      );
    case "neighbors":
      return (
        <div className="dt-demo dt-demo--neighbors" role="img" aria-label="The same color as a small square on light paper and on dark paper">
          <span><i /></span><span><i /></span>
        </div>
      );
    case "readable":
      return (
        <table className="dt-demo dt-pairs">
          <caption className="sr-only">Contrast of the text pairs in both editions</caption>
          <thead><tr><th scope="col">Pair</th><th scope="col">Sunlit</th><th scope="col">After dark</th></tr></thead>
          <tbody>
            {PAIRS.map(([text, on]) => (
              <tr key={`${text}-${on}`}>
                <th scope="row">
                  <span style={{ color: `var(--${text})`, background: `var(--${on})` }} aria-hidden="true">Aa</span> {text} on {on}
                </th>
                <td>{contrastRatio(color(text).light, color(on).light)!.toFixed(1)}:1</td>
                <td>{contrastRatio(color(text).dark, color(on).dark)!.toFixed(1)}:1</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "not-color-alone":
      return (
        <div className="dt-demo dt-demo--gray" role="img" aria-label="Two events in gray. One is crossed out and stamped Canceled">
          <p><b>Coffee meetup</b> <span>9 AM</span></p>
          <p><b><s>Beach cleanup</s></b> <span className="dt-stamp">Canceled</span></p>
        </div>
      );
    case "two-faces":
      return (
        <div className="dt-demo dt-demo--faces">
          <p>See you <em>out there.</em></p>
          <p>Saturday at nine, by the pier. Bring a chair.</p>
        </div>
      );
    case "thin-lines":
      return (
        <div className="dt-demo dt-demo--thin" role="img" aria-label="The word lighthouse in Bodoni, very large and then very small">
          <span>lighthouse</span><span>lighthouse</span>
        </div>
      );
    case "short-lines":
      return (
        <div className="dt-demo dt-demo--measure">
          <div><small>As wide as it goes</small><p>{SAMPLE}</p></div>
          <div><small>45 characters</small><p>{SAMPLE}</p></div>
        </div>
      );
    case "close":
      return (
        <div className="dt-demo dt-demo--groups" role="img" aria-label="Nine dots that read as three groups because of the gaps between them">
          {[0, 1, 2].map((group) => <span key={group}><i /><i /><i /></span>)}
        </div>
      );
    case "rules":
      return (
        <div className="dt-demo dt-demo--rules" role="img" aria-label="Three lines: 1 pixel, 5 pixels and 7 pixels thick">
          <span>1px, next item</span><span>5px, next section</span><span>7px, the end</span>
        </div>
      );
    case "crooked":
      return (
        <div className="dt-demo dt-demo--cards" role="img" aria-label="Three cards in a row. The middle one is tilted">
          <i /><i /><i />
        </div>
      );
    case "pressable":
      return <PressKey />;
    case "targets":
      return <Targets />;
    case "motion":
      return <div className="dt-demo dt-demo--motion"><span className="dt-card">Point here</span></div>;
  }
}
