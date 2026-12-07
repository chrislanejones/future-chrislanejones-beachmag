const colors = ["#ef5750", "#ffc45d", "#48b58a", "#75bcec"];

/** A string of lights along `points`. `lit` picks which points carry a bulb (all by default). */
export function ChristmasLights({ points, lit }: { points: [number, number][]; lit?: number[] }) {
  const bulbs = lit ? lit.map(index => points[index]) : points;
  return (
    <g aria-hidden="true">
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
