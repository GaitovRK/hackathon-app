import type { ItemCategory, OutfitSlot, OutfitTemplate, Season } from '@prisma/client';
import type { Candidate, EngineItem, SlotMap } from './types';

export interface TemplateDef {
  base: OutfitTemplate;
  layered: OutfitTemplate;
  required: OutfitSlot[];
}

/** Slot templates: separates (top + bottom + shoes) or dress (dress + shoes), each optionally layered. */
export const TEMPLATES: TemplateDef[] = [
  { base: 'separates', layered: 'separates_layered', required: ['top', 'bottom', 'shoes'] },
  { base: 'dress', layered: 'dress_layered', required: ['dress', 'shoes'] },
];

export const SLOT_CATEGORY: Record<OutfitSlot, ItemCategory> = {
  top: 'top',
  bottom: 'bottom',
  dress: 'dress',
  outerwear: 'outerwear',
  shoes: 'shoes',
  accessory: 'accessory',
};

/** Categories that belong to a single template: an anchor from one of them decides the template. */
const ONE_TEMPLATE = new Set<ItemCategory>(['top', 'bottom', 'dress']);

export const COLD_SEASONS = new Set<Season>(['autumn', 'winter']);

export type ByCategory = Record<ItemCategory, EngineItem[]>;

export function groupByCategory(items: EngineItem[]): ByCategory {
  const by: ByCategory = { top: [], bottom: [], dress: [], outerwear: [], shoes: [], accessory: [] };
  for (const i of items) by[i.category].push(i);
  return by;
}

/** True when at least one template can be filled from these items. */
export function canFillAnyTemplate(items: EngineItem[]): boolean {
  const by = groupByCategory(items);
  return TEMPLATES.some((t) => t.required.every((slot) => by[SLOT_CATEGORY[slot]].length > 0));
}

/**
 * The pool for outfits built around `anchor`: it is the only item of its category, and the templates it cannot be part of
 * lose their pieces (a top or bottom rules out dresses, a dress rules out tops and bottoms).
 */
export function poolAround(anchor: EngineItem, items: EngineItem[]): EngineItem[] {
  const excluded = new Set<ItemCategory>([anchor.category]);
  if (anchor.category === 'dress') excluded.add('top').add('bottom');
  if (anchor.category === 'top' || anchor.category === 'bottom') excluded.add('dress');
  return [anchor, ...items.filter((i) => !excluded.has(i.category))];
}

/**
 * The categories the closet still needs before `anchor` can be styled; empty when it can be. The dress template only
 * counts when there is a dress already, so nobody is told to buy a dress to wear their shoes.
 */
export function missingAround(anchor: EngineItem, items: EngineItem[]): ItemCategory[] {
  const by = groupByCategory(poolAround(anchor, items));
  const lists = TEMPLATES.map((t) => t.required.map((slot) => SLOT_CATEGORY[slot]))
    .filter((required) => !ONE_TEMPLATE.has(anchor.category) || required.includes(anchor.category))
    .map((required) => required.filter((c) => by[c].length === 0))
    .filter((missing) => !missing.includes('dress'));
  return lists.sort((a, b) => a.length - b.length)[0] ?? [];
}

/** Every base combination (required slots only) for every template. `perSlotCap` keeps the product bounded. */
export function enumerateBaseCandidates(items: EngineItem[], perSlotCap = 12): Candidate[] {
  const by = groupByCategory(items);
  const out: Candidate[] = [];
  for (const t of TEMPLATES) {
    const pools = t.required.map((slot) => by[SLOT_CATEGORY[slot]].slice(0, perSlotCap));
    if (pools.some((p) => p.length === 0)) continue;
    const walk = (depth: number, slots: SlotMap) => {
      if (depth === t.required.length) {
        out.push({ template: t.base, slots: { ...slots }, items: Object.values(slots) as EngineItem[] });
        return;
      }
      for (const item of pools[depth]) {
        slots[t.required[depth]] = item;
        walk(depth + 1, slots);
      }
      delete slots[t.required[depth]];
    };
    walk(0, {});
  }
  return out;
}

export const templateOf = (base: OutfitTemplate, layered: boolean): OutfitTemplate => {
  if (!layered) return base;
  return base === 'dress' ? 'dress_layered' : 'separates_layered';
};

/** A copy of the candidate with one more slot filled. */
export function withSlot(c: Candidate, slot: OutfitSlot, item: EngineItem): Candidate {
  const slots = { ...c.slots, [slot]: item };
  return { template: slot === 'outerwear' ? templateOf(c.template, true) : c.template, slots, items: Object.values(slots) as EngineItem[] };
}
