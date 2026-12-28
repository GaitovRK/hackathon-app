import type { COLORS, ITEM_CATEGORIES, OCCASIONS, PATTERNS, SEASONS } from './photo-tags';

type Category = (typeof ITEM_CATEGORIES)[number];
type Color = (typeof COLORS)[number];
type PatternTag = (typeof PATTERNS)[number];
type SeasonTag = (typeof SEASONS)[number];
type OccasionTag = (typeof OCCASIONS)[number];

/**
 * Pure helpers that turn the words a vision model uses ("Gray", "dark blue", "T-shirt", "fall") into our enums, one
 * field at a time, so a single odd tag never throws the whole answer away. Each returns null when nothing matches.
 */

/** Lowercase words separated by single spaces: "Light-Blue" / "light_blue" → "light blue". */
export const words = (value: unknown): string =>
  typeof value === 'string'
    ? value
        .toLowerCase()
        .replace(/[^a-z]+/g, ' ')
        .trim()
    : '';

const lookup = <T extends string>(groups: Record<T, string>): Map<string, T> =>
  new Map((Object.entries(groups) as [T, string][]).flatMap(([tag, list]) => list.split(', ').map((w): [string, T] => [w, tag])));

const COLOR_WORDS = lookup<Color>({
  white: 'white',
  black: 'black, jet black',
  grey: 'grey, gray, charcoal, silver, graphite',
  navy: 'navy, dark blue, midnight blue, indigo',
  beige: 'beige, khaki, sand, stone, taupe, nude, oatmeal, champagne',
  camel: 'camel, tan, caramel, cognac',
  brown: 'brown, chocolate, bronze, mocha',
  olive: 'olive, army green, military green',
  blue: 'blue, denim, cobalt, turquoise, royal blue',
  light_blue: 'light blue, sky blue, baby blue, pale blue, ice blue, powder blue, light wash',
  red: 'red, scarlet, crimson',
  burgundy: 'burgundy, maroon, wine, bordeaux, dark red, oxblood',
  pink: 'pink, rose, fuchsia, magenta, blush, coral, salmon',
  green: 'green, emerald, mint, sage, teal, forest green',
  yellow: 'yellow, mustard, gold, golden',
  orange: 'orange, rust, terracotta, peach, copper',
  purple: 'purple, violet, lavender, lilac, plum, mauve',
  cream: 'cream, ivory, ecru, eggshell, off white, offwhite',
});

/** Our own color names only, for free text: a "rose print" or "gold buttons" is not the garment's color. */
const PLAIN_COLOR_WORDS = new Map<string, Color>([...new Set(COLOR_WORDS.values())].map((c): [string, Color] => [c.replace('_', ' '), c]).concat([['gray', 'grey']]));

const CATEGORY_WORDS = lookup<Category>({
  top: 'top, tops, shirt, tshirt, tee, blouse, shell, sweater, jumper, pullover, knit, knitwear, crewneck, turtleneck, hoodie, sweatshirt, cardigan, polo, tank, camisole, bodysuit, breton, vest',
  bottom: 'bottom, bottoms, pants, trousers, jeans, chinos, slacks, skirt, shorts, leggings, joggers, sweatpants, culottes',
  dress: 'dress, dresses, gown, sundress, jumpsuit, romper',
  outerwear: 'outerwear, jacket, coat, overcoat, blazer, trench, parka, windbreaker, raincoat, puffer, gilet, waistcoat, bomber, suit',
  shoes: 'shoe, shoes, footwear, sneaker, sneakers, trainers, boot, boots, heels, pumps, loafers, sandals, flats, oxfords, mules, slippers',
  accessory: 'accessory, accessories, bag, handbag, tote, backpack, purse, clutch, scarf, hat, cap, beanie, belt, watch, gloves, tie, sunglasses, jewelry, jewellery, necklace, socks, tights',
});

const PATTERN_WORDS = lookup<PatternTag>({
  solid: 'solid, plain, none',
  stripe: 'stripe, stripes, striped, pinstripe',
  check: 'check, checked, checkered, plaid, tartan, gingham, houndstooth',
  print: 'print, printed, floral, graphic, animal, leopard, polka, dots, dotted, abstract, paisley, logo, camouflage',
  texture: 'texture, textured, ribbed, cable, knit, knitted, quilted, pleated, lace, corduroy, tweed',
});

const SEASON_WORDS = lookup<SeasonTag>({ spring: 'spring', summer: 'summer', autumn: 'autumn, fall', winter: 'winter' });

const OCCASION_WORDS = lookup<OccasionTag>({
  work: 'work, office, business',
  friends: 'friends, social',
  date: 'date, date night',
  event: 'event, party, wedding, formal',
  casual: 'casual, everyday, weekend',
  sport: 'sport, sports, gym, workout, athletic',
  travel: 'travel, vacation, holiday',
});

/** The first color named in a text; "dark blue" beats "blue" because it starts earlier, longer phrases win a tie. */
const firstColor = (value: unknown, map: Map<string, Color>): Color | null => {
  const text = ` ${words(value)} `;
  let best: { at: number; length: number; color: Color } | null = null;
  for (const [phrase, color] of map) {
    const at = text.indexOf(` ${phrase} `);
    if (at >= 0 && (!best || at < best.at || (at === best.at && phrase.length > best.length))) best = { at, length: phrase.length, color };
  }
  return best?.color ?? null;
};
export const matchColor = (value: unknown): Color | null => firstColor(value, COLOR_WORDS);
/** The same for a name or description, where only our own color names are safe to read. */
export const matchColorInText = (value: unknown): Color | null => firstColor(value, PLAIN_COLOR_WORDS);

/** Details that contain a garment word but name none ("cap sleeve", "boot cut", "tie-dye"). */
const DETAILS = /\b(cap sleeved?|boot cut|tie (?:dyed?|neck|waist|front))\b/g;

/** The category of one word, singular or plural ("jackets", "watches"). */
const garmentWord = (w: string): Category | undefined => CATEGORY_WORDS.get(w) ?? CATEGORY_WORDS.get(w.replace(/s$/, '')) ?? CATEGORY_WORDS.get(w.replace(/es$/, ''));

/**
 * The last garment word decides, as in English: "shirt dress" is a dress, "dress shirt" is a top. Whatever follows
 * "with", "and", a comma or a bracket is an extra ("Shirt with tie").
 */
export function matchCategory(value: unknown): Category | null {
  if (typeof value !== 'string') return null;
  const text = words(value.split(/\bwith\b|\band\b|[&+,(]/i)[0])
    .replace(/\bt shirt/g, 'tshirt')
    .replace(DETAILS, ' ');
  return (
    text
      .split(' ')
      .reverse()
      .map(garmentWord)
      .find((c) => c !== undefined) ?? null
  );
}

export const matchPattern = (value: unknown): PatternTag | null =>
  words(value)
    .split(' ')
    .map((w) => PATTERN_WORDS.get(w))
    .find((p) => p !== undefined) ?? null;

/**
 * A list (or one string) of tags; unknown entries are dropped, duplicates removed. "Autumn/Winter" is two entries, and an
 * entry we don't know as a whole is read by its first known word ("smart casual").
 */
const matchList = <T extends string>(value: unknown, map: Map<string, T>): T[] => {
  const list: unknown[] = Array.isArray(value) ? value : [value];
  const entries = list.flatMap((v) => (typeof v === 'string' ? v.split(/[,/&]|\band\b/i).map(words) : []));
  const read = (entry: string) => map.get(entry) ?? entry.split(' ').map((w) => map.get(w)).find((tag) => tag !== undefined);
  return [...new Set(entries.map(read).filter((v): v is T => v !== undefined))];
};
export const matchSeasons = (value: unknown): SeasonTag[] => matchList(value, SEASON_WORDS);
export const matchOccasions = (value: unknown): OccasionTag[] => matchList(value, OCCASION_WORDS);

/** 1–5 from a number or a numeric string, rounded and clamped; null for anything else. */
export function matchLevel(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.max(1, Math.min(5, Math.round(n))) : null;
}

/** Trimmed text cut to `max` characters; null when it is not text or empty. */
export const matchText = (value: unknown, max: number): string | null => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max).trim() : null);
