/**
 * Colours used by the donut, legends, transaction rows and category list.
 * There must be enough distinct values for every category: with the old
 * three-colour palette Food and Bills shared one colour, and Shopping, Drinks
 * and Other shared another, so a pie with two of them looked like a single
 * slice.
 */
export const CATEGORY_COLORS = [
  '#FFC93C', // gold
  '#4EA8DE', // blue
  '#E07A5F', // clay
  '#81B29A', // sage
  '#9B5DE5', // violet
  '#00A19B', // teal
  '#F2CC8F', // sand
  '#F15BB5', // rose
  '#6C8CFF', // periwinkle
  '#FF8A5B', // orange
];

export const DEFAULT_CATEGORIES = [
  { name: 'Food', color: CATEGORY_COLORS[0], icon: '🍕' },
  { name: 'Drinks & Milk', color: CATEGORY_COLORS[1], icon: '🥛' },
  { name: 'Transport', color: CATEGORY_COLORS[3], icon: '🚗' },
  { name: 'Bills', color: CATEGORY_COLORS[2], icon: '📄' },
  { name: 'Shopping', color: CATEGORY_COLORS[4], icon: '🛍️' },
  { name: 'Health', color: CATEGORY_COLORS[5], icon: '💊' },
  { name: 'Other', color: CATEGORY_COLORS[7], icon: '📦' },
];

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function getCategoryColor(categories, name) {
  const category = categories.find((item) => item.name === name);
  const storedColor = String(category?.color || '').trim();
  // Honour any real hex colour, including the distinct defaults the API seeds
  // ('#E07A5F', '#4EA8DE', ...) and colours picked in Settings. Only a missing
  // or malformed value falls back to the palette.
  if (HEX_COLOR.test(storedColor)) return storedColor;

  const key = String(name || 'Other').toLowerCase();
  const hash = [...key].reduce((value, character) => value + character.charCodeAt(0), 0);
  return CATEGORY_COLORS[hash % CATEGORY_COLORS.length];
}

/** First palette colour not already taken, so a new category stays distinct. */
export function getNextCategoryColor(categories = []) {
  const used = new Set(
    categories.map((category) => String(category?.color || '').toUpperCase()).filter(Boolean)
  );
  return CATEGORY_COLORS.find((color) => !used.has(color.toUpperCase())) || CATEGORY_COLORS[0];
}

/**
 * Gives each visible slice its own colour. A stored colour is kept when it is
 * unique; a duplicate takes the next free palette colour, so two categories can
 * never merge visually in the donut.
 */
export function assignCategoryColors(items, categories = []) {
  const usedColors = new Set();

  return items.map((item) => {
    let color = getCategoryColor(categories, item.name);
    if (usedColors.has(color.toUpperCase())) {
      color = CATEGORY_COLORS.find((option) => !usedColors.has(option.toUpperCase())) || color;
    }
    usedColors.add(color.toUpperCase());
    return { ...item, color };
  });
}

export function getCategoryIcon(name) {
  const n = name.toLowerCase();
  if (
    n.includes('milk') ||
    n.includes('doodh') ||
    n.includes('lassi') ||
    n.includes('shake') ||
    n.includes('dairy')
  )
    return '🥛';
  if (
    n.includes('drink') ||
    n.includes('beverage') ||
    n.includes('juice') ||
    n.includes('soda') ||
    n.includes('pepsi') ||
    n.includes('coke') ||
    n.includes('cold drink') ||
    n.includes('water')
  )
    return '🥤';
  if (
    n.includes('coffee') ||
    n.includes('tea') ||
    n.includes('cafe') ||
    n.includes('starbucks') ||
    n.includes('chai')
  )
    return '☕';
  if (
    n.includes('rent') ||
    n.includes('home') ||
    n.includes('house') ||
    n.includes('room') ||
    n.includes('apartment') ||
    n.includes('flat') ||
    n.includes('stay')
  )
    return '🏠';
  if (
    n.includes('movie') ||
    n.includes('cinema') ||
    n.includes('netflix') ||
    n.includes('show') ||
    n.includes('entertainment') ||
    n.includes('game') ||
    n.includes('gaming') ||
    n.includes('fun') ||
    n.includes('play')
  )
    return '🎬';
  if (
    n.includes('travel') ||
    n.includes('flight') ||
    n.includes('trip') ||
    n.includes('hotel') ||
    n.includes('tour') ||
    n.includes('vacation')
  )
    return '✈️';
  if (
    n.includes('grocer') ||
    n.includes('supermarket') ||
    n.includes('mart') ||
    n.includes('market') ||
    n.includes('ration') ||
    n.includes('sauda')
  )
    return '🛒';
  if (
    n.includes('gym') ||
    n.includes('workout') ||
    n.includes('fit') ||
    n.includes('sport') ||
    n.includes('run') ||
    n.includes('exercise')
  )
    return '💪';
  if (n.includes('pet') || n.includes('dog') || n.includes('cat') || n.includes('animal'))
    return '🐾';
  if (
    n.includes('gift') ||
    n.includes('present') ||
    n.includes('birthday') ||
    n.includes('anniversary')
  )
    return '🎁';
  if (
    n.includes('school') ||
    n.includes('book') ||
    n.includes('college') ||
    n.includes('uni') ||
    n.includes('education') ||
    n.includes('course') ||
    n.includes('study')
  )
    return '📚';
  if (
    n.includes('salary') ||
    n.includes('income') ||
    n.includes('freelance') ||
    n.includes('invest') ||
    n.includes('earn') ||
    n.includes('cash')
  )
    return '💵';
  if (
    n.includes('car') ||
    n.includes('bike') ||
    n.includes('cycle') ||
    n.includes('taxi') ||
    n.includes('uber') ||
    n.includes('ride') ||
    n.includes('careem') ||
    n.includes('indrive')
  )
    return '🚗';
  if (
    n.includes('shop') ||
    n.includes('cloth') ||
    n.includes('fashion') ||
    n.includes('shoe') ||
    n.includes('dress') ||
    n.includes('buying')
  )
    return '🛍️';
  if (
    n.includes('sub') ||
    n.includes('spotify') ||
    n.includes('youtube') ||
    n.includes('prime') ||
    n.includes('membership')
  )
    return '📱';
  if (
    n.includes('insur') ||
    n.includes('insure') ||
    n.includes('tax') ||
    n.includes('loan') ||
    n.includes('debt') ||
    n.includes('interest')
  )
    return '🛡️';
  if (
    n.includes('salon') ||
    n.includes('hair') ||
    n.includes('spa') ||
    n.includes('beauty') ||
    n.includes('makeup') ||
    n.includes('parlor')
  )
    return '💇';
  if (
    n.includes('med') ||
    n.includes('doc') ||
    n.includes('pharm') ||
    n.includes('hospital') ||
    n.includes('health') ||
    n.includes('ill') ||
    n.includes('sick')
  )
    return '💊';
  if (
    n.includes('food') ||
    n.includes('eat') ||
    n.includes('lunch') ||
    n.includes('dinner') ||
    n.includes('breakfast') ||
    n.includes('restaurant')
  )
    return '🍕';
  if (
    n.includes('bill') ||
    n.includes('utility') ||
    n.includes('electric') ||
    n.includes('gas') ||
    n.includes('water') ||
    n.includes('internet') ||
    n.includes('wifi') ||
    n.includes('phone') ||
    n.includes('mobile')
  )
    return '📄';
  return '🏷️';
}

export function formatCurrency(amount, currency = 'PKR') {
  const symbols = { PKR: 'PKR ', USD: '$' };
  const prefix = symbols[currency] || `${currency} `;
  const value = Number(amount) || 0;
  return prefix + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export const uid = () => Math.random().toString(36).slice(2, 10);
