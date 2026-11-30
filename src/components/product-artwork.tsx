import { useId } from "react";

type ProductArtworkProps = {
  name: string;
  category: string;
};

type PackageType = "bottle" | "can" | "bag" | "tube" | "roll" | "card" | "box";

const palettes = [
  ["#f97316", "#fed7aa", "#9a3412"],
  ["#15803d", "#bbf7d0", "#166534"],
  ["#2563eb", "#bfdbfe", "#1e40af"],
  ["#9333ea", "#e9d5ff", "#6b21a8"],
  ["#db2777", "#fbcfe8", "#9d174d"],
  ["#0f766e", "#99f6e4", "#115e59"],
  ["#ca8a04", "#fef08a", "#854d0e"],
  ["#dc2626", "#fecaca", "#991b1b"],
  ["#4f46e5", "#c7d2fe", "#3730a3"],
];

function hash(value: string) {
  let result = 0;
  for (let index = 0; index < value.length; index++) {
    result = (result * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(result);
}

function getPackageType(name: string, category: string): PackageType {
  const product = name.toLowerCase();
  const section = category.toLowerCase();

  if (section === "services" || /gift card|top-up/.test(product)) return "card";
  if (/toilet paper|paper towel|facial tissue|napkin|cotton wool/.test(product)) return "roll";
  if (/toothpaste|shaving cream|antiseptic cream|glue|tomato paste/.test(product)) return "tube";
  if (/canned|can\b|jar|beans|corn|evaporated milk|condensed milk/.test(product)) return "can";
  if (/foil|cling film|zip bags|plates|cups|straws|containers|scouring pads|plasters|cotton buds|face masks|thermometer|bandage|razor|scissors|lighter|matches|light bulbs|batteries|padlock|charger|notebook|cards|toy|school supplies|umbrella|hangers|pegs|sewing kit/.test(product)) return "box";
  if (/rice|pasta|flour|sugar|salt|spice|pepper|powder|cereal|oats|nuts|chips|biscuits|cookies|candy|chocolate|food|diapers|pads|wipes|tea bags|coffee|yeast/.test(product)) return "bag";
  if (/soap bar|bath bar|dish soap bar|candles/.test(product)) return "box";
  if (/lotion|jelly|deodorant|roll-on|spray|parfum|gel|wash|sanitiser|detergent|softener|cleaner|bleach|disinfectant|shampoo|conditioner|oil|mouthwash|juice|water|drink|ketchup|mayonnaise|sauce|jam|honey|butter|margarine|vinegar|soy|extract|air freshener|insect spray/.test(product)) return "bottle";
  if (/pet|dog|cat/.test(section) || /dog food|cat food|pet treats/.test(product)) return "bag";
  if (/body care|hair care|soap|shaving|health|first aid/.test(section)) return "bottle";
  return "box";
}

function getLabelLines(name: string) {
  const words = name.split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > 15 && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export function ProductArtwork({ name, category }: ProductArtworkProps) {
  const gradientId = `product-art-${useId().replace(/:/g, "")}`;
  const [main, light, dark] = palettes[hash(`${category}-${name}`) % palettes.length];
  const packageType = getPackageType(name, category);
  const lines = getLabelLines(name);
  const labelStart = {
    bottle: 96,
    can: 83,
    bag: 83,
    tube: 83,
    roll: 93,
    card: 96,
    box: 101,
  }[packageType];

  return (
    <svg
      className="product-artwork"
      style={{ width: "100%", height: "100%" }}
      viewBox="0 0 260 170"
      role="img"
      aria-label={`${name} product illustration`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={main} />
        </linearGradient>
      </defs>
      <circle cx="130" cy="85" r="67" fill="#ffffff" opacity=".52" />
      <circle cx="48" cy="43" r="5" fill={light} />
      <circle cx="209" cy="119" r="8" fill={light} opacity=".7" />
      <ellipse cx="130" cy="151" rx="49" ry="7" fill="#183777" opacity=".09" />

      {packageType === "bottle" && (
        <>
          <path d="M111 31h38v15l12 12v79q0 9-9 9h-44q-9 0-9-9V58l12-12z" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".22" strokeWidth="2" />
          <rect x="114" y="21" width="32" height="13" rx="3" fill={dark} />
          <path d="M111 48h38" stroke="#fff" strokeOpacity=".7" strokeWidth="3" />
          <rect x="105" y="77" width="50" height="45" rx="7" fill="#fff" opacity=".91" />
          <path d="M113 83h34" stroke={main} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {packageType === "can" && (
        <>
          <rect x="96" y="37" width="68" height="104" rx="12" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".25" strokeWidth="2" />
          <ellipse cx="130" cy="43" rx="31" ry="7" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M99 57h62v61H99z" fill="#fff" opacity=".9" />
          <path d="M108 68h44" stroke={main} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="130" cy="136" rx="31" ry="5" fill={dark} opacity=".18" />
        </>
      )}

      {packageType === "bag" && (
        <>
          <path d="M99 39h62l12 22-7 78q-1 8-9 8h-54q-8 0-9-8l-7-78z" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".24" strokeWidth="2" />
          <path d="M99 39h62l8 14H92z" fill={dark} opacity=".88" />
          <path d="M99 66h62l-4 49h-54z" fill="#fff" opacity=".9" />
          <path d="M111 76h38" stroke={main} strokeWidth="4" strokeLinecap="round" />
          <path d="M103 125h54" stroke="#fff" strokeOpacity=".45" strokeWidth="2" />
        </>
      )}

      {packageType === "tube" && (
        <>
          <path d="M107 34h46l-5 91q-1 10-10 10h-16q-9 0-10-10z" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".24" strokeWidth="2" />
          <path d="M107 34h46l-3 19h-40z" fill={dark} opacity=".88" />
          <rect x="117" y="132" width="26" height="9" rx="2" fill={dark} />
          <path d="M111 69h38v42h-38z" fill="#fff" opacity=".92" />
          <path d="M117 77h26" stroke={main} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {packageType === "roll" && (
        <>
          <path d="M100 54q0-12 12-12h36q12 0 12 12v75q0 11-12 11h-36q-12 0-12-11z" fill="#fff" stroke="#d8e1ec" strokeWidth="2" />
          <ellipse cx="130" cy="54" rx="30" ry="9" fill="#f8fafc" stroke="#d8e1ec" strokeWidth="2" />
          <ellipse cx="130" cy="54" rx="10" ry="4" fill={light} />
          <path d="M102 71q28 10 56 0M101 84q29 10 58 0M101 97q29 10 58 0" fill="none" stroke={light} strokeWidth="3" />
          <path d="M108 113h44" stroke={main} strokeWidth="3" strokeLinecap="round" />
          <rect x="105" y="78" width="50" height="27" rx="5" fill="#fff" opacity=".93" />
          <ellipse cx="130" cy="129" rx="29" ry="8" fill="#eef2f7" stroke="#d8e1ec" strokeWidth="2" />
        </>
      )}

      {packageType === "card" && (
        <>
          <rect x="82" y="48" width="96" height="70" rx="12" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".3" strokeWidth="2" />
          <path d="M83 68h94" stroke="#fff" strokeOpacity=".8" strokeWidth="16" />
          <circle cx="99" cy="93" r="6" fill="#fff" opacity=".9" />
          <path d="M95 108h26" stroke={dark} strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {packageType === "box" && (
        <>
          <path d="M91 59 130 38l39 21v68l-39 21-39-21z" fill={`url(#${gradientId})`} stroke={dark} strokeOpacity=".25" strokeWidth="2" />
          <path d="m91 59 39 21 39-21M130 80v68" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2" />
          <path d="M103 89h54v29h-54z" fill="#fff" opacity=".92" />
          <path d="M111 96h38" stroke={main} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      <text
        x="130"
        y={labelStart}
        textAnchor="middle"
        fill={dark}
        fontFamily="Arial, sans-serif"
        fontSize="7"
        fontWeight="700"
      >
        {lines.map((line, index) => (
          <tspan
            key={line}
            x="130"
            dy={index === 0 ? 0 : 9}
            textLength={packageType === "card" ? 65 : 42}
            lengthAdjust="spacingAndGlyphs"
          >
            {line.toUpperCase()}
          </tspan>
        ))}
      </text>
      <text x="130" y="159" textAnchor="middle" fill={dark} fontFamily="Arial, sans-serif" fontSize="7" fontWeight="700" letterSpacing="1.2">
        {category.toUpperCase().slice(0, 23)}
      </text>
    </svg>
  );
}
