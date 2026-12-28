import { matchCategory, matchColor, matchLevel, matchOccasions, matchPattern, matchSeasons, matchText } from './garment-normalize';
import { COLORS, ITEM_CATEGORIES, OCCASIONS, PATTERNS, SEASONS } from './photo-tags';

describe('garment-normalize', () => {
  it('keeps every value of our own enums', () => {
    for (const c of COLORS) expect(matchColor(c)).toBe(c);
    for (const c of ITEM_CATEGORIES) expect(matchCategory(c)).toBe(c);
    for (const p of PATTERNS) expect(matchPattern(p)).toBe(p);
    expect(matchSeasons([...SEASONS])).toEqual([...SEASONS]);
    expect(matchOccasions([...OCCASIONS])).toEqual([...OCCASIONS]);
  });

  it.each([
    ['gray', 'grey'],
    ['Dark Blue', 'navy'],
    ['light-blue', 'light_blue'],
    ['navy blue', 'navy'],
    ['dark green', 'green'],
    ['off-white', 'cream'],
    ['black and white', 'black'],
    ['heather gray', 'grey'],
    ['tangerine', null],
    ['', null],
    [null, null],
  ])('color %s → %s', (input, expected) => expect(matchColor(input)).toBe(expected));

  it.each([
    ['T-shirt', 'top'],
    ['dress shirt', 'top'],
    ['shirt dress', 'dress'],
    ['Dress shoes', 'shoes'],
    ['jean jacket', 'outerwear'],
    ['hat', 'accessory'],
    ['thing', null],
    [undefined, null],
  ])('category %s → %s', (input, expected) => expect(matchCategory(input)).toBe(expected));

  it('reads patterns, seasons and occasions in the words models use', () => {
    expect(matchPattern('floral print')).toBe('print');
    expect(matchPattern('plaid')).toBe('check');
    expect(matchPattern('swirly')).toBeNull();
    expect(matchSeasons(['Fall', 'autumn', 'monsoon'])).toEqual(['autumn']);
    expect(matchSeasons('spring, summer')).toEqual(['spring', 'summer']);
    expect(matchOccasions(['office', 'party', 3])).toEqual(['work', 'event']);
    expect(matchOccasions(undefined)).toEqual([]);
  });

  it('reads levels and text', () => {
    expect([matchLevel(3), matchLevel('4'), matchLevel(2.6), matchLevel(12), matchLevel(''), matchLevel('high'), matchLevel(null)]).toEqual([3, 4, 3, 5, null, null, null]);
    expect([matchText('  Navy knit ', 80), matchText('abcdef', 3), matchText('   ', 5), matchText(4, 5)]).toEqual(['Navy knit', 'abc', null, null]);
  });
});
