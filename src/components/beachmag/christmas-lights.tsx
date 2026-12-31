const colors = ["#ef5750", "#ffc45d", "#48b58a", "#75bcec"];

/** A string of lights along `points`, up for Christmas and New Year only (christmas.css, newyear.css). `lit` picks which points carry a bulb (all by default). */
export function ChristmasLights({ points, lit }: { points: [number, number][]; lit?: number[] }) {
  const bulbs = lit ? lit.map(index => points[index]) : points;
  return (
    <g className="light-string" aria-hidden="true">
      <polyline points={points.map(point => point.join(",")).join(" ")} fill="none" stroke="#495448" strokeWidth=".8" />
      {bulbs.map(([x, y], index) => (
        <g key={x} style={{ color: colors[index % colors.length] }}>
          <path d={`M${x} ${y}v2`} stroke="#485348" strokeWidth="1" />
          <ellipse className="christmas-bulb" cx={x} cy={y + 3} rx="1.35" ry="2" fill="currentColor" />
        </g>
      ))}
    </g>
  );
}

/** Evergreen wreath surrounding the tower's striped rescue ring. */
export function TowerTrim() {
  return (
    <g className="tower-trim">
      <path d="M14 74 Q34 96 55 70 Q86 95 114 74 Q124 93 141 113" fill="none" stroke="#236046" strokeWidth="3" />
      <ChristmasLights points={[[15,74],[23,80],[33,83],[43,80],[53,71],[74,80],[85,82],[97,81],[112,74],[120,85],[128,96],[139,110]]} />
      <g transform="translate(58 82)" fill="none">
        <circle r="12" stroke="#184833" strokeWidth="7" />
        <circle r="14" stroke="#488458" strokeDasharray="1 2" strokeWidth="5" />
        <circle r="10" stroke="#fff3cf" strokeWidth="4" />
        <circle r="10" stroke="#c43428" strokeWidth="4.2" strokeDasharray="7.85 7.85" />
        <path fill="#c43428" d="M0-14Q-12-23-8-10L-2-13L-5-5L0-8L4-5L2-13Q13-6 8-19Z" />
      </g>
      <g className="tower-day" stroke="#123839" strokeWidth=".65">
        <g transform="translate(16 132) rotate(19)">
          <path d="M-5 14Q-9-19 0-31Q9-19 5 14Z" fill="#ce462c" />
          <path d="M0-29V14" stroke="#ffe8b3" />
        </g>
        {/* A gull in a stocking cap, perched on the roof. */}
        <g transform="translate(84 31)">
          <path d="M-2 0v-4m4 5v-5" />
          <path fill="#fff6dc" d="M-12-6Q-1-5 0-10Q2-16 7-10L8-7L5-6Q3 1-12-6Z" />
          <path fill="#d23c2d" d="M0-11Q-1-22 8-14L10-11Q6-14 0-11Z" />
          <circle cx="10" cy="-11" r="1.5" fill="white" />
          <circle cx="5" cy="-9" r=".55" />
        </g>
      </g>
      <g className="tower-night" fill="#ffdb87">
        <path d="M36 51L45 50V60L36 61ZM51 49L57 48V59L51 60ZM65 48L72 49V65L65 64ZM75 49L82 50V66L75 65ZM85 51L90 52V65L85 65Z" />
        <path d="M47-8L48.6 0L55-3L50 2L60 3L50 4L54 9L48.5 6L47 15L45.5 6L40 9L44 4L34 3L44 2L39-3L45.5 0Z" fill="#fff9d9" />
        <path d="M7 40l1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM136 52l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
      </g>
    </g>
  );
}

export function FooterLights() {
  return (
    <div className="footer-lights" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <svg key={index} viewBox="0 0 100 21">
          <ChristmasLights points={[[0,1],[10,5],[20,8],[30,10],[40,11],[50,12],[60,11],[70,10],[80,8],[90,5],[100,1]]} lit={[1,2,3,4,5,6,7,8,9]} />
        </svg>
      ))}
    </div>
  );
}
