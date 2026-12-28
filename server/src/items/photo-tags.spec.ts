import { buildFlatLayPrompt, DEFAULT_PHOTO_GARMENT, DEFAULT_PHOTO_TAGS, extractJson, parsePhotoGarments } from './photo-tags';

const shirt = {
  category: 'top',
  subcategory: 'shirt',
  name: 'White oxford shirt',
  description: 'white cotton oxford button-down shirt',
  primaryColor: 'white',
  pattern: 'solid',
  formality: 4,
  warmth: 2,
  seasons: ['spring', 'summer'],
  occasions: ['work', 'date'],
};
const jeans = { ...shirt, category: 'bottom', subcategory: 'jeans', name: 'Blue jeans', description: 'mid-wash straight-leg blue jeans', primaryColor: 'blue', formality: 2 };

describe('parsePhotoGarments', () => {
  it('accepts a valid JSON string with one garment and fills secondaryColor', () => {
    expect(parsePhotoGarments(JSON.stringify({ garments: [shirt] }))).toEqual({ tagged: true, garments: [{ ...shirt, secondaryColor: null }] });
  });

  it('keeps every garment (multi-garment photo) in order', () => {
    const r = parsePhotoGarments({ garments: [shirt, jeans] });
    expect(r.tagged).toBe(true);
    expect(r.garments.map((g) => g.name)).toEqual(['White oxford shirt', 'Blue jeans']);
  });

  it('caps at 4 garments', () => {
    const r = parsePhotoGarments({ garments: [shirt, jeans, shirt, jeans, shirt, jeans] });
    expect(r.garments).toHaveLength(4);
  });

  it('empty garments = no clothing (tagged, nothing to add)', () => {
    expect(parsePhotoGarments('{"garments": []}')).toEqual({ tagged: true, garments: [] });
  });

  it('tolerates markdown fences and prose around the JSON', () => {
    const text = 'Sure! Here you go:\n```json\n' + JSON.stringify({ garments: [shirt] }) + '\n```\nHope this helps.';
    expect(parsePhotoGarments(text)).toMatchObject({ tagged: true, garments: [{ name: 'White oxford shirt' }] });
  });

  it('falls back to all seasons / casual when the model returns empty arrays', () => {
    const r = parsePhotoGarments({ garments: [{ ...shirt, seasons: [], occasions: [] }] });
    expect(r.tagged).toBe(true);
    expect(r.garments[0].seasons).toEqual(['spring', 'summer', 'autumn', 'winter']);
    expect(r.garments[0].occasions).toEqual(['casual']);
  });

  it('#46: keeps every readable tag of a realistic answer that used to turn into a grey "My item"', () => {
    const answer = JSON.stringify({
      garments: [
        {
          category: 'Sweater',
          subcategory: 'crewneck sweater',
          name: 'Red wool sweater',
          description: 'bright red chunky wool crewneck sweater',
          primaryColor: 'Bright red',
          secondaryColor: 'none',
          pattern: 'cable knit',
          formality: '2',
          warmth: 4.4,
          seasons: ['Fall', 'winter'],
          occasions: ['casual', 'office', 'brunch'],
        },
      ],
    });
    expect(parsePhotoGarments(answer)).toEqual({
      tagged: true,
      garments: [
        {
          category: 'top',
          subcategory: 'crewneck sweater',
          name: 'Red wool sweater',
          description: 'bright red chunky wool crewneck sweater',
          primaryColor: 'red',
          secondaryColor: null,
          pattern: 'texture',
          formality: 2,
          warmth: 4,
          seasons: ['autumn', 'winter'],
          occasions: ['casual', 'work'],
        },
      ],
    });
  });

  it.each([
    ['a color outside our list, read from the name', { primaryColor: 'heliotrope', name: 'Green shirt' }, { primaryColor: 'green' }],
    ['a color nobody can read', { primaryColor: 'heliotrope', name: 'Shirt', description: 'a shirt' }, { primaryColor: 'grey' }],
    ['a category outside our list, read from the subcategory', { category: 'garment', subcategory: 'skirt' }, { category: 'bottom' }],
    ['out-of-range levels', { formality: 9, warmth: 0 }, { formality: 5, warmth: 1 }],
    ['levels that are not numbers', { formality: 'smart', warmth: null }, { formality: 3, warmth: 3 }],
    ['a missing description', { description: undefined }, { description: 'White oxford shirt' }],
    ['an empty name', { name: '  ' }, { name: 'shirt' }],
    ['texts that are too long', { name: 'n'.repeat(200), subcategory: 's'.repeat(80) }, { name: 'n'.repeat(80), subcategory: 's'.repeat(40) }],
    ['a second color equal to the first', { secondaryColor: 'White' }, { secondaryColor: null }],
  ])('only loses the odd tag: %s', (_label, over, expected) => {
    const r = parsePhotoGarments({ garments: [{ ...shirt, ...over }] });
    expect(r.tagged).toBe(true);
    expect(r.garments[0]).toMatchObject(expected);
    expect(r.garments[0].occasions).toEqual(['work', 'date']); // the other tags survive
  });

  it('asks the user to check (tagged:false) when no field says what the garment is, keeping its other tags', () => {
    const r = parsePhotoGarments({ garments: [jeans, { ...shirt, category: 'thing', subcategory: 'item', name: 'Red thing', primaryColor: 'red' }] });
    expect(r).toMatchObject({ tagged: false, reason: 'unknown_category' });
    expect(r.garments.map((g) => [g.category, g.primaryColor])).toEqual([
      ['bottom', 'blue'],
      ['top', 'red'],
    ]);
  });

  it.each([
    ['an object that is no garment', { error: 'busy' }, 'invalid_shape'],
    ['garments that are not objects', { garments: ['shirt'] }, 'invalid_shape'],
    ['not JSON', 'no json here', 'invalid_json'],
    ['null', null, 'invalid_shape'],
  ])('falls back to one default garment with tagged:false on %s', (_label, input, reason) => {
    expect(parsePhotoGarments(input)).toEqual({ tagged: false, garments: [DEFAULT_PHOTO_GARMENT], reason });
  });

  it.each([
    ['one garment without the wrapper', shirt],
    ['the same as text', JSON.stringify(shirt)],
    ['a top-level list', [shirt]],
    ['a top-level list as text with prose', `Here you go: ${JSON.stringify([shirt])}`],
    ['a stray string in the list', { garments: ['shirt', shirt] }],
  ])('still reads the garment from %s', (_label, input) => {
    expect(parsePhotoGarments(input)).toEqual({ tagged: true, garments: [{ ...shirt, secondaryColor: null }] });
  });

  it('defaults are a sensible top for all seasons', () => {
    expect(DEFAULT_PHOTO_TAGS).toMatchObject({ category: 'top', name: 'My item', formality: 3, warmth: 3, seasons: ['spring', 'summer', 'autumn', 'winter'] });
    expect(DEFAULT_PHOTO_GARMENT).toMatchObject({ ...DEFAULT_PHOTO_TAGS, description: 'garment' });
  });
});

describe('buildFlatLayPrompt', () => {
  it('puts the garment description into the fixed flat-lay style prompt', () => {
    const p = buildFlatLayPrompt('cream cable-knit cropped cardigan with gold buttons');
    expect(p).toMatch(/^Product flat-lay photo of only the cream cable-knit cropped cardigan with gold buttons from the reference image/);
    expect(p).toMatch(/plain pure white background/);
    expect(p).toMatch(/no person, no body, no hanger, no mannequin, no other clothing, no text/);
  });

  it('collapses whitespace, truncates long descriptions and falls back to "garment"', () => {
    expect(buildFlatLayPrompt('  navy   wool\n coat ')).toContain('only the navy wool coat from');
    expect(buildFlatLayPrompt('x'.repeat(500))).toContain(`only the ${'x'.repeat(200)} from`);
    expect(buildFlatLayPrompt('   ')).toContain('only the garment from');
  });
});

describe('extractJson', () => {
  it('throws when there is no object', () => {
    expect(() => extractJson('[]')).toThrow();
  });
});
