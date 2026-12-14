// Coordinates are measured on the original banner (320 × 175), before the
// responsive polaroid crop. Each path follows one specific fixture or eave.
const aerial = "M130 92L141 103L161 95L151 85Z M94 133L119 125";
export const strands: Record<string, string> = {
  "/about": "M59 85L109 89L133 80 M144 51L151 46L159 51L166 46L173 51L180 47L187 51L193 48",
  "/admin-showcase": "M136 96L163 92L239 104L213 110Z M136 96L213 110",
  "/blog": "M137 101L149 94L161 101 M231 72H267",
  "/browser-tabs": "M142 81L168 89L197 82 M174 110L197 101",
  "/career-and-resume": "M0 27L15 25L137 36L222 40 M140 53L220 54",
  "/conferences": "M0 50L85 39L199 64 M90 84L197 80",
  "/contact": "M145 99Q161 104 179 101Q196 105 214 99",
  "/design-system": "M42 43L114 38L261 42 M143 56L169 57 M201 58L225 59",
  "/events": "M126 58L319 47 M117 117Q146 124 171 115Q197 124 221 113",
  "/lets-meet": "M133 94Q154 101 175 97Q197 103 219 94",
  "/projects": "M60 51L102 43L147 50 M60 51L80 54L147 50",
  "/react-maintenance": aerial,
  "/wordpress-maintenance": aerial,
  "/site-history": "M72 46L147 7L153 12L159 9L169 17L180 10L190 26L195 24L201 30L208 23L220 42L231 41L234 45L238 41L246 52 M60 75L102 61L147 70",
  "/site-map": "M159 15H185V22H159Z M157 48H191 M155 93H176 M179 123H194",
};

export function SceneLights({ path, focus }: { path: string; focus: string }) {
  const d = strands[path];
  if (!d) return null;
  const [x, y] = focus.split(" ");
  return (
    <div className="scene-lights" aria-hidden="true">
      <svg viewBox="0 0 320 175" preserveAspectRatio="none" fill="none" strokeLinecap="round"
        style={{ left: x, top: y, transform: `translate(-${x}, -${y})` }}>
        <path d={d} stroke="#254634" strokeWidth="1" />
        <path className="scene-bulbs" d={d} stroke="#c93222" strokeDasharray=".1 9.9" strokeWidth="1.9" />
        <path className="scene-bulbs" d={d} stroke="#ffcf53" strokeDasharray=".1 9.9" strokeDashoffset="5" strokeWidth="1.9" />
      </svg>
    </div>
  );
}
