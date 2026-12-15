const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
export const formatINR = (n: number) => inr.format(n);

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const isHexColor = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s);

/** Black or white, whichever reads better on the given hex background. */
export function readableText(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
}

function mix(hex: string, other: string, t: number) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(other.slice(1), 16);
  const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("")}`;
}

/** CSS variables for a restaurant's brand: solid, readable text colour, soft/tint backgrounds, dark ink. */
export const brandStyle = (color: string) =>
  ({
    "--brand": color,
    "--brand-fg": readableText(color),
    "--brand-deep": mix(color, "#000000", 0.22),
    "--brand-ink": mix(color, "#000000", 0.45),
    "--brand-soft": mix(color, "#ffffff", 0.88),
    "--brand-tint": mix(color, "#fffdf9", 0.94),
  }) as React.CSSProperties;

const EMOJI: [RegExp, string][] = [
  [/pizza/, "🍕"], [/burger/, "🍔"], [/sandwich|toast/, "🥪"], [/noodle|chinese|chowmein|manchurian/, "🍜"],
  [/biryani|pulao|rice/, "🍛"], [/misal|usal|curry|thali|dal|sabzi|paneer|main/, "🍲"],
  [/roti|naan|paratha|bread|kulcha/, "🫓"], [/soup/, "🥣"], [/salad|starter|appetizer|snack|chaat/, "🥗"],
  [/tea|chai|coffee/, "☕"], [/lassi|tak|mattha|buttermilk|juice|shake|drink|beverage|mocktail|soda|cola/, "🥤"],
  [/ice ?cream|kulfi/, "🍨"], [/cake|pastry|brownie/, "🍰"], [/dessert|desert|sweet|gulab|halwa|jalebi/, "🍮"],
  [/egg|breakfast|omelette/, "🍳"], [/chicken|non.?veg|tandoor|kebab|grill/, "🍗"], [/fish|seafood|prawn/, "🍤"],
  [/fries|sides?/, "🍟"], [/momo|dumpling/, "🥟"], [/dosa|idli|south/, "🥞"], [/wrap|roll/, "🌯"],
];

/** Picks a food emoji from a dish / category name. */
export function foodEmoji(name: string, fallback = "🍽️") {
  const n = name.toLowerCase();
  return EMOJI.find(([re]) => re.test(n))?.[1] ?? fallback;
}

export const minutesSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 60000);

export function timeAgo(iso: string) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN");
}

export const STATUS_LABEL = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;
