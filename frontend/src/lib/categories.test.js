import { describe, expect, it } from 'vitest';
import {
  CATEGORY_COLORS,
  DEFAULT_CATEGORIES,
  assignCategoryColors,
  getCategoryColor,
  getNextCategoryColor,
} from './categories';

describe('category colours', () => {
  it('gives every default category its own colour', () => {
    const colors = DEFAULT_CATEGORIES.map((category) => category.color.toUpperCase());
    expect(new Set(colors).size).toBe(DEFAULT_CATEGORIES.length);
  });

  it('honours a hex colour stored by the API or picked in Settings', () => {
    expect(getCategoryColor([{ name: 'Tech', color: '#123456' }], 'Tech')).toBe('#123456');
    expect(getCategoryColor([{ name: 'Tech', color: '#e07a5f' }], 'Tech')).toBe('#e07a5f');
  });

  it('falls back to the palette for a malformed colour', () => {
    const color = getCategoryColor([{ name: 'Tech', color: 'not-a-colour' }], 'Tech');
    expect(CATEGORY_COLORS).toContain(color);
  });

  it('picks an unused colour for a new category', () => {
    const next = getNextCategoryColor(DEFAULT_CATEGORIES);
    expect(CATEGORY_COLORS).toContain(next);
    expect(DEFAULT_CATEGORIES.map((category) => category.color.toUpperCase())).not.toContain(
      next.toUpperCase()
    );
  });

  it('never gives two visible slices the same colour', () => {
    const categories = [
      { name: 'Shopping', color: '#D9DADC' },
      { name: 'Tech', color: '#D9DADC' },
      { name: 'Food', color: '#FFC93C' },
    ];
    const slices = assignCategoryColors(
      [
        { name: 'Shopping', value: 60000 },
        { name: 'Tech', value: 5000 },
        { name: 'Food', value: 1200 },
      ],
      categories
    );

    const colors = slices.map((slice) => slice.color.toUpperCase());
    expect(new Set(colors).size).toBe(slices.length);
  });
});
