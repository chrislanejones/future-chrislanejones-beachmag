// New Year's artwork (January 1 to 3, 2027). Every page carries it, hidden, and
// newyear.css shows it under html.newyear, so a page cached in December is
// ready at midnight. Drawn in the units of the drawing it sits on.

const YEAR = "2027";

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

/** The lifeguard stand at New Year, in the stand's 162 × 180 units: the year on
 *  the rail and two fireworks over the water. */
export function NewYearStand() {
  return (
    <g className="newyear-stand">
      <g className="newyear-sky big"><Burst rays={24} radius={22} /></g>
      <g className="newyear-sky small"><Burst rays={16} radius={11.5} /></g>
      {/* The year board, hung square on the rail. */}
      <g transform="translate(85 86) rotate(4.6)">
        <rect className="board-face" x="-23" y="-9.5" width="46" height="19" rx="1.6" />
        <rect className="board-rim" x="-21.2" y="-7.7" width="42.4" height="15.4" rx=".8" fill="none" />
        <text className="board-text" y="5.4" textAnchor="middle">{YEAR}</text>
      </g>
    </g>
  );
}

/** A string of pennants, 30 units to a flag, with the year on the middle four. */
function PennantString({ flags, className }: { flags: number; className: string }) {
  const width = flags * 30, first = (flags - YEAR.length) / 2;
  const sag = (x: number) => 3 + 11 * (1 - ((x * 2) / width - 1) ** 2);
  return (
    <svg className={`footer-pennants ${className}`} viewBox={`0 0 ${width} 44`} aria-hidden="true">
      {Array.from({ length: flags }, (_, i) => {
        const x = 15 + i * 30, digit = YEAR[i - first];
        return (
          <g key={i} className={digit ? "pennant-year" : i % 2 ? "pennant-odd" : undefined}>
            <path d={`M${x - 12} ${sag(x - 12).toFixed(1)}L${x + 12} ${sag(x + 12).toFixed(1)}L${x} ${(sag(x) + 27).toFixed(1)}Z`} />
            {digit && <text x={x} y={(sag(x) + 13.5).toFixed(1)} textAnchor="middle">{digit}</text>}
          </g>
        );
      })}
      <path className="pennant-line" fill="none" d={`M0 3Q${width / 2} 25 ${width} 3`} />
    </svg>
  );
}

/** Pennants over the footer, from one page margin to the other. Phones get half
 *  as many, so the year stays readable (newyear.css picks). */
export function FooterPennants() {
  return (
    <>
      <PennantString flags={24} className="wide" />
      <PennantString flags={12} className="narrow" />
    </>
  );
}
