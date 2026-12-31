// New Year's artwork (January 1 to 3, 2027). Every page carries it, hidden, and
// newyear.css shows it under html.newyear, so a page cached in December is
// ready at midnight. Drawn in the units of the drawing it sits on.

/** What the flip board on the rail reads. */
export type BoardText = "3" | "2" | "1" | "2027";

// Rays of four lengths in turn, so the burst looks thrown rather than ruled.
const REACH = [.93, .74, .88, .66];

/** One firework around 0,0: long rays with a spark at each tip, short ones between. */
function Burst({ rays, radius }: { rays: number; radius: number }) {
  const at = (turn: number, r: number) => `${(Math.cos(turn) * r).toFixed(2)} ${(Math.sin(turn) * r).toFixed(2)}`;
  const turns = Array.from({ length: rays }, (_, i) => (i * Math.PI * 2) / rays);
  const half = Math.PI / rays;
  return (
    <g className="newyear-burst" fill="none" strokeLinecap="round">
      <path d={turns.map((t, i) => `M${at(t, radius * (i % 2 ? .24 : .15))}L${at(t, radius * REACH[i % 4])}`).join("")} strokeWidth=".7" />
      <path d={turns.map((t) => `M${at(t + half, radius * .34)}L${at(t + half, radius * .62)}`).join("")} strokeWidth=".5" />
      <path d={turns.map((t, i) => `M${at(t, radius * (REACH[i % 4] + .07))}h.01`).join("")} strokeWidth="1.3" />
    </g>
  );
}

/** The lifeguard stand's ball drop, in the stand's 162 × 180 units: a mirrored
 *  buoy on the mast, the year on the rail, and two fireworks over the water. */
export function NewYearStand({ board }: { board: BoardText }) {
  return (
    <g className="newyear-stand">
      <g className="newyear-sky big"><Burst rays={24} radius={22} /></g>
      <g className="newyear-sky small"><Burst rays={16} radius={11.5} /></g>
      {/* The flip board, hung square on the rail. The key replays the flip for each reading. */}
      <g transform="translate(85 86) rotate(4.6)">
        <g key={board} className="newyear-board">
          <rect className="board-face" x="-23" y="-9.5" width="46" height="19" rx="1.6" />
          <rect className="board-rim" x="-21.2" y="-7.7" width="42.4" height="15.4" rx=".8" fill="none" />
          <text className="board-text" y="5.4" textAnchor="middle">{board}</text>
        </g>
      </g>
      <g transform="translate(47.3 1)">
        <g className="newyear-buoy">
          <circle className="buoy-body" r="8.6" />
          {/* Mirror tiles: the curved seams of a ball seen from a little above. */}
          <path className="buoy-seams" fill="none" d="M-7-5Q0-2.4 7-5M-8.3 4.1Q0 7 6.9 5.1M-3.2-8Q-7 0-3.2 8M3.2-8Q7 0 3.2 8M0-8.6V8.6" />
          <path className="buoy-stripe" d="M-8.5-1.6Q0 1.4 8.5-1.6L8.3 2.3Q0 5.3-8.3 2.3Z" />
          <path className="buoy-shine" d="M-5.6-3.2Q-4.6-5.8-2.2-6.4" fill="none" />
          <circle className="buoy-rim" r="8.6" fill="none" />
          {/* After dark a glint catches it. */}
          <path className="buoy-glint" d="M-6-12Q-5.5-6.5 0-6Q-5.5-5.5-6 0Q-6.5-5.5-12-6Q-6.5-6.5-6-12Z" />
        </g>
      </g>
    </g>
  );
}

/** A striped paper party hat, in the Santa hat's units and place. */
export function PartyHat() {
  return (
    <g className="party-hat" strokeWidth=".65" strokeLinecap="round" strokeLinejoin="round">
      <path className="hat-paper" d="M-11 1.6L.6-20L10 1.6Q-.5-2.2-11 1.6Z" stroke="none" />
      <path className="hat-stripe" stroke="none" d="M-8.6-2.9Q-.4-6.4 8.2-2.5L6.6-6.2Q-.2-9.4-6.4-7ZM-4.2-11.1Q.2-12.9 4.7-10.6L3.2-14Q.4-15.3-2.2-14.8Z" />
      <path d="M-11 1.6L.6-20L10 1.6Q-.5-2.2-11 1.6Z" fill="none" stroke="currentColor" />
      <path className="hat-tuft" d="M.6-20L-2.6-23.4M.6-20L-.6-24.8M.6-20L2.2-24.6M.6-20L4.2-22.6" fill="none" />
    </g>
  );
}

const FLAGS = 12;
const YEAR = "2027";
const FIRST = (FLAGS - YEAR.length) / 2;

/** A short string of pennants over the footer, with the year on the middle four. */
export function FooterPennants() {
  const sag = (x: number) => 3 + 11 * (1 - ((x - 180) / 180) ** 2);
  return (
    <svg className="footer-pennants" viewBox="0 0 360 44" aria-hidden="true">
      {Array.from({ length: FLAGS }, (_, i) => {
        const x = 15 + i * 30, digit = YEAR[i - FIRST];
        return (
          <g key={i} className={digit ? "pennant-year" : i % 2 ? "pennant-odd" : undefined}>
            <path d={`M${x - 12} ${sag(x - 12).toFixed(1)}L${x + 12} ${sag(x + 12).toFixed(1)}L${x} ${(sag(x) + 27).toFixed(1)}Z`} />
            {digit && <text x={x} y={(sag(x) + 13.5).toFixed(1)} textAnchor="middle">{digit}</text>}
          </g>
        );
      })}
      <path className="pennant-line" fill="none" d="M0 3Q180 25 360 3" />
    </svg>
  );
}
