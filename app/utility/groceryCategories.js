// Store-aisle categories for the grocery list, in the order they're shown.
export const GROCERY_CATEGORIES = [
  'Produce',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Spices',
  'Frozen',
  'Drinks',
  'Household',
  'Other',
]

const KEYWORDS = {
  Produce: [
    'apple', 'banana', 'lemon', 'lime', 'orange', 'berry', 'berries', 'grape', 'avocado', 'tomato',
    'potato', 'onion', 'garlic', 'shallot', 'carrot', 'celery', 'lettuce', 'spinach', 'kale', 'cabbage',
    'broccoli', 'cauliflower', 'pepper', 'jalapeno', 'cucumber', 'zucchini', 'squash', 'mushroom',
    'corn', 'pea', 'bean sprout', 'green bean', 'cilantro', 'parsley', 'basil', 'mint', 'dill',
    'thyme', 'rosemary', 'ginger', 'scallion', 'green onion', 'leek', 'peach', 'pear', 'mango',
    'pineapple', 'melon', 'herb', 'salad', 'fruit', 'vegetable',
  ],
  'Meat & Seafood': [
    'chicken', 'beef', 'steak', 'pork', 'bacon', 'sausage', 'ham', 'turkey', 'lamb', 'ground',
    'salmon', 'tuna', 'shrimp', 'fish', 'cod', 'tilapia', 'crab', 'prosciutto', 'pepperoni', 'meat',
  ],
  'Dairy & Eggs': [
    'milk', 'butter', 'cheese', 'cheddar', 'mozzarella', 'parmesan', 'cream', 'yogurt', 'yoghurt',
    'egg', 'sour cream', 'half and half', 'ricotta', 'feta',
  ],
  Bakery: ['bread', 'bun', 'roll', 'bagel', 'tortilla', 'pita', 'croissant', 'muffin', 'baguette'],
  Spices: [
    'salt', 'black pepper', 'paprika', 'cumin', 'cinnamon', 'oregano', 'chili powder', 'nutmeg',
    'turmeric', 'curry', 'seasoning', 'spice', 'bay leaf', 'cayenne', 'vanilla',
  ],
  Pantry: [
    'flour', 'sugar', 'rice', 'pasta', 'noodle', 'spaghetti', 'oil', 'vinegar', 'sauce', 'ketchup',
    'mustard', 'mayo', 'honey', 'syrup', 'broth', 'stock', 'can', 'canned', 'beans', 'lentil', 'oat',
    'cereal', 'peanut butter', 'jam', 'baking', 'yeast', 'cornstarch', 'chocolate', 'nut', 'almond',
    'walnut', 'pecan', 'soy', 'cracker', 'chip', 'tomato paste', 'coconut milk',
  ],
  Frozen: ['frozen', 'ice cream', 'ice'],
  Drinks: ['water', 'juice', 'soda', 'coffee', 'tea', 'wine', 'beer', 'sparkling'],
  Household: [
    'paper towel', 'toilet paper', 'napkin', 'soap', 'detergent', 'foil', 'plastic wrap', 'trash bag',
    'sponge', 'shampoo', 'toothpaste',
  ],
}

// Checked in this order so "frozen peas" lands in Frozen and "black pepper" in Spices.
const MATCH_ORDER = ['Household', 'Frozen', 'Spices', 'Drinks', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery', 'Pantry', 'Produce']

export const normalizeName = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ')

// Best-guess aisle from the item text, e.g. "2 cups shredded cheddar" -> Dairy & Eggs.
// Phrases ("peanut butter", "green bean") are tried before single words ("butter", "beans").
export const guessCategory = (name) => {
  const text = ` ${normalizeName(name)} `
  const matches = (word) => new RegExp(`[^a-z]${word}(e?s)?[^a-z]`).test(text)
  for (const phrases of [true, false]) {
    for (const category of MATCH_ORDER) {
      if (KEYWORDS[category].some((word) => word.includes(' ') === phrases && matches(word))) {
        return category
      }
    }
  }
  return 'Other'
}
