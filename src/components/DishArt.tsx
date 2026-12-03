import type { MenuItem } from "@/lib/types";

/**
 * Original flat illustrations used when a dish has no photo yet. Picked by
 * dish name and category so a biryani gets a leaf donne and coffee a steel tumbler.
 */

type Kind = "biryani" | "rice" | "starter" | "meal" | "drink" | "dessert" | "dosa" | "plate";

export function dishKind(name: string, category = ""): Kind {
  const t = `${name} ${category}`.toLowerCase();
  if (/biryani|donne/.test(t)) return "biryani";
  if (/coffee|tea|chai|juice|lassi|beverage|buttermilk|drink/.test(t)) return "drink";
  if (/jamun|payasa|halwa|kheer|dessert|sweet|ice cream/.test(t)) return "dessert";
  if (/dosa|idli|vada|uttapam/.test(t)) return "dosa";
  if (/mudde|meal|thali|oota/.test(t)) return "meal";
  if (/pulao|rice|bath|khichdi|fried rice/.test(t)) return "rice";
  if (/kebab|manchurian|chicken|fry|dry|starter|65|tikka|paneer/.test(t)) return "starter";
  return "plate";
}

const BG: Record<Kind, string> = {
  biryani: "#e9a62a",
  rice: "#e8c25a",
  starter: "#c8562f",
  meal: "#5c8a4a",
  drink: "#7a5a3c",
  dessert: "#b5523b",
  dosa: "#d99a3a",
  plate: "#9a6b3d",
};

function Grains({ cx, cy, r, color, n = 46, seed = 1 }: { cx: number; cy: number; r: number; color: string; n?: number; seed?: number }) {
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 137.508 + seed * 31) * (Math.PI / 180);
        const d = r * Math.sqrt(((i * 7 + seed) % n) / n);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d * 0.55;
        return <ellipse key={i} cx={x} cy={y} rx="7" ry="2.6" transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />;
      })}
    </g>
  );
}

function Art({ kind }: { kind: Kind }) {
  switch (kind) {
    case "biryani":
      return (
        <g>
          <ellipse cx="200" cy="300" rx="150" ry="34" fill="#000" opacity="0.12" />
          {/* areca-leaf donne */}
          <path d="M60 210 Q200 330 340 210 L320 270 Q200 340 80 270 Z" fill="#c98a4a" />
          <path d="M60 210 Q200 330 340 210" fill="none" stroke="#8f5a2a" strokeWidth="4" />
          <ellipse cx="200" cy="205" rx="140" ry="58" fill="#f7e7c0" />
          <Grains cx={200} cy={200} r={120} color="#f0c86a" n={70} />
          <Grains cx={200} cy={200} r={110} color="#fff6dc" n={50} seed={5} />
          <ellipse cx="170" cy="190" rx="38" ry="26" fill="#9b4a1f" />
          <ellipse cx="236" cy="206" rx="34" ry="22" fill="#a8542a" />
          <circle cx="262" cy="178" r="7" fill="#3f7a35" />
          <circle cx="146" cy="214" r="6" fill="#3f7a35" />
          <path d="M120 170 q10 -12 22 0" stroke="#3f7a35" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M280 205 a14 8 0 1 0 28 0" fill="#f4f0e6" />
        </g>
      );
    case "rice":
      return (
        <g>
          <ellipse cx="200" cy="300" rx="140" ry="30" fill="#000" opacity="0.12" />
          <ellipse cx="200" cy="230" rx="150" ry="70" fill="#e6e9ea" />
          <ellipse cx="200" cy="222" rx="128" ry="54" fill="#fbf3dc" />
          <Grains cx={200} cy={218} r={110} color="#f3dfa6" n={70} />
          {[150, 190, 236, 260, 172].map((x, i) => (
            <circle key={i} cx={x} cy={200 + (i % 2) * 26} r="7" fill={i % 2 ? "#e07a2f" : "#3f8a3a"} />
          ))}
        </g>
      );
    case "starter":
      return (
        <g>
          <ellipse cx="200" cy="300" rx="150" ry="30" fill="#000" opacity="0.14" />
          <ellipse cx="200" cy="232" rx="160" ry="70" fill="#f1efe9" />
          <ellipse cx="200" cy="226" rx="136" ry="54" fill="#e5e1d8" />
          {[
            [140, 210], [190, 200], [240, 212], [165, 245], [220, 248], [268, 236], [118, 238],
          ].map(([x, y], i) => (
            <g key={i}>
              <ellipse cx={x} cy={y} rx="26" ry="19" fill={i % 2 ? "#8e2f1b" : "#a83a1f"} />
              <ellipse cx={x - 6} cy={y - 6} rx="8" ry="4" fill="#d9663c" opacity="0.7" />
            </g>
          ))}
          <path d="M120 190 l10 -10 M270 200 l12 -6 M200 180 l4 -12" stroke="#3f8a3a" strokeWidth="5" strokeLinecap="round" />
          <circle cx="300" cy="215" r="14" fill="#f5e7a0" />
          <circle cx="300" cy="215" r="9" fill="none" stroke="#e8cf5d" strokeWidth="3" />
        </g>
      );
    case "meal":
      return (
        <g>
          <path d="M40 260 Q200 150 360 250 Q300 330 200 330 Q90 330 40 260 Z" fill="#2f6b2a" />
          <path d="M60 255 Q200 170 340 248" fill="none" stroke="#7fb062" strokeWidth="3" />
          <circle cx="170" cy="250" r="44" fill="#7a4b3a" />
          <circle cx="158" cy="238" r="12" fill="#946250" />
          <ellipse cx="260" cy="250" rx="42" ry="24" fill="#c8571f" />
          <ellipse cx="255" cy="244" rx="20" ry="8" fill="#e27a3e" />
          <circle cx="108" cy="276" r="16" fill="#e9d38f" />
          <ellipse cx="300" cy="288" rx="26" ry="12" fill="#f3efe4" />
        </g>
      );
    case "drink":
      return (
        <g>
          <ellipse cx="200" cy="320" rx="110" ry="22" fill="#000" opacity="0.15" />
          {/* steel dabara */}
          <path d="M100 280 L300 280 L284 316 Q200 334 116 316 Z" fill="#c9ced3" />
          <ellipse cx="200" cy="280" rx="100" ry="20" fill="#e3e7ea" />
          {/* tumbler */}
          <path d="M150 120 L250 120 L238 290 Q200 300 162 290 Z" fill="#d7dce0" />
          <path d="M150 120 L250 120 L247 160 L153 160 Z" fill="#c1c7cc" />
          <ellipse cx="200" cy="120" rx="50" ry="12" fill="#e9ecee" />
          <ellipse cx="200" cy="122" rx="44" ry="9" fill="#d9b48a" />
          <ellipse cx="190" cy="120" rx="16" ry="4" fill="#f2dcc0" />
          <path d="M170 150 L176 280" stroke="#fff" strokeWidth="6" opacity="0.6" strokeLinecap="round" />
          <path d="M184 92 q10 -16 0 -30 M210 96 q10 -16 0 -30" stroke="#fff" strokeWidth="4" fill="none" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    case "dessert":
      return (
        <g>
          <ellipse cx="200" cy="300" rx="130" ry="26" fill="#000" opacity="0.14" />
          <path d="M80 210 Q200 330 320 210 Z" fill="#d7dce0" />
          <ellipse cx="200" cy="210" rx="120" ry="34" fill="#e8c06a" />
          <circle cx="170" cy="204" r="36" fill="#6e2a14" />
          <circle cx="236" cy="208" r="34" fill="#7c3118" />
          <ellipse cx="158" cy="192" rx="12" ry="6" fill="#a3502c" />
          <ellipse cx="226" cy="196" rx="11" ry="5" fill="#a3502c" />
        </g>
      );
    case "dosa":
      return (
        <g>
          <ellipse cx="200" cy="300" rx="160" ry="28" fill="#000" opacity="0.12" />
          <ellipse cx="200" cy="240" rx="170" ry="66" fill="#eef0f2" />
          <path d="M50 250 Q200 140 350 240 Q200 300 50 250 Z" fill="#d8933a" />
          <path d="M70 248 Q200 170 330 240" fill="none" stroke="#b56f22" strokeWidth="4" />
          <circle cx="110" cy="288" r="20" fill="#f6f1e2" />
          <circle cx="160" cy="300" r="18" fill="#c8571f" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="200" cy="300" rx="150" ry="30" fill="#000" opacity="0.12" />
          <ellipse cx="200" cy="232" rx="160" ry="70" fill="#f1efe9" />
          <ellipse cx="200" cy="226" rx="120" ry="48" fill="#d4893a" />
          <ellipse cx="180" cy="216" rx="40" ry="16" fill="#e8a75a" />
          <circle cx="250" cy="226" r="8" fill="#3f8a3a" />
        </g>
      );
  }
}

export function DishArt({ name, category, className = "" }: { name: string; category?: string; className?: string }) {
  const kind = dishKind(name, category);
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={`Illustration of ${name}`}>
      <rect x="-400" y="-400" width="1200" height="1200" fill={BG[kind]} />
      <circle cx="200" cy="200" r="180" fill="#fff" opacity="0.08" />
      <Art kind={kind} />
    </svg>
  );
}

/** The owner's photo when there is one, otherwise the illustration. */
export function DishImage({ item, className = "" }: { item: Pick<MenuItem, "name"> & Partial<Pick<MenuItem, "category" | "photo">>; className?: string }) {
  if (item.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.photo} alt={item.name} className={`object-cover ${className}`} />;
  }
  return <DishArt name={item.name} category={item.category} className={className} />;
}
