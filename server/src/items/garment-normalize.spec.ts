import { matchCategory, matchColor, matchColorInText, matchLevel, matchOccasions, matchPattern, matchSeasons, matchText } from './garment-normalize';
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
    ['Jackets', 'outerwear'],
    ['T-shirts', 'top'],
    ['hoodies', 'top'],
    ['watches', 'accessory'],
    ['vest', 'top'],
    ['suit', 'outerwear'],
    ['Shirt with tie', 'top'],
    ['Top & belt', 'top'],
    ['Jeans (boot cut)', 'bottom'],
    ['bootcut jeans', 'bottom'],
    ['cap sleeve', null],
    ['Tie-dye tee', 'top'],
    ['Tie-dye', null],
    ['glasses', null],
    ['thing', null],
    [undefined, null],
  ])('category %s → %s', (input, expected) => expect(matchCategory(input)).toBe(expected));

  it('reads only our own color names in a name or description', () => {
    expect(['Rose print dress', 'Gold button blazer', 'Stone washed jeans'].map(matchColorInText)).toEqual([null, null, null]);
    expect(['Light blue shirt', 'Gray wool coat', 'navy knit with gold buttons'].map(matchColorInText)).toEqual(['light_blue', 'grey', 'navy']);
  });

  it('reads combined and longer list entries', () => {
    expect(matchOccasions(['business casual', 'work/office', 'Casual wear', 'date night'])).toEqual(['work', 'casual', 'date']);
    expect(matchOccasions(['smart casual'])).toEqual(['casual']);
    expect(matchSeasons(['Autumn/Winter'])).toEqual(['autumn', 'winter']);
    expect(matchSeasons('spring and summer')).toEqual(['spring', 'summer']);
    expect(matchSeasons(['all seasons'])).toEqual([]); // the caller then uses all four
  });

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
