/** Where existing tools sit: who they target (known vs new customers) and who decides (owner vs agent). */
const PLAYERS: { name: string; x: number; y: number; us?: boolean }[] = [
  { name: "Hattira", x: 600, y: 112, us: true },
  { name: "Owner.com (US)", x: 470, y: 150 },
  { name: "Popmenu (US)", x: 248, y: 160 },
  { name: "uEngage Prism", x: 300, y: 272 },
  { name: "Reelo", x: 212, y: 302 },
  { name: "WhatsApp tools", x: 290, y: 345 },
  { name: "Petpooja CRM", x: 160, y: 368 },
  { name: "Meta Advantage+", x: 560, y: 288 },
  { name: "Swiggy / Zomato ads", x: 640, y: 360 },
];

export function PositioningMap() {
  const x0 = 120, x1 = 700, y0 = 50, y1 = 410, mx = 410, my = 230;
  return (
    <svg viewBox="0 0 740 450" className="w-full" role="img" aria-label="Positioning map: no Indian tool is an acquisition agent for small restaurants">
      <rect x={mx} y={y0} width={x1 - mx} height={my - y0} fill="var(--turmeric)" fillOpacity="0.12" />
      <line x1={mx} x2={mx} y1={y0} y2={y1} stroke="var(--line)" strokeDasharray="4 4" />
      <line x1={x0} x2={x1} y1={my} y2={my} stroke="var(--line)" strokeDasharray="4 4" />
      <path d={`M${x0} ${y1}H${x1}M${x0} ${y1}V${y0}`} stroke="var(--slate)" strokeWidth="1.25" fill="none" />
      <text x={x0} y="436" fontSize="12.5" fill="var(--slate)">Known customers (retention)</text>
      <text x={x1} y="436" fontSize="12.5" fill="var(--slate)" textAnchor="end">New customers nearby (acquisition)</text>
      <text x="96" y="140" fontSize="12.5" fill="var(--slate)" textAnchor="middle" transform="rotate(-90 96 140)">Agent decides</text>
      <text x="96" y="325" fontSize="12.5" fill="var(--slate)" textAnchor="middle" transform="rotate(-90 96 325)">Owner runs a tool</text>
      <text x={mx + 14} y={y0 + 22} fontSize="13" fontWeight="700" fill="var(--ink)">Acquisition agents: the gap in India</text>
      <text x={x0 + 14} y={y0 + 22} fontSize="13" fontWeight="600" fill="var(--slate)">Retention agents</text>
      <text x={x0 + 14} y={y1 - 12} fontSize="13" fontWeight="600" fill="var(--slate)">Retention tools</text>
      <text x={mx + 14} y={y1 - 12} fontSize="13" fontWeight="600" fill="var(--slate)">Acquisition tools</text>
      {PLAYERS.map((p) => (
        <g key={p.name}>
          <circle cx={p.x} cy={p.y} r={p.us ? 9 : 6} fill={p.us ? "var(--turmeric)" : "var(--paper)"} stroke={p.us ? "var(--ink)" : "var(--slate)"} strokeWidth={p.us ? 2 : 1.25} />
          <text x={p.x + (p.x > 600 && !p.us ? -12 : 12)} y={p.y + 4} fontSize="12.5" fontWeight={p.us ? 700 : 400}
            textAnchor={p.x > 600 && !p.us ? "end" : "start"} fill="var(--ink)">{p.name}</text>
        </g>
      ))}
    </svg>
  );
}
