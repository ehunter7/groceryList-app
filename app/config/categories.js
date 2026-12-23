import { Cake, Coffee, Apple, Sandwich, UtensilsCrossed } from 'lucide-react-native'

// Stored on each recipe as { label, value }. `value` matches what older recipes saved.
export const categories = [
  { label: 'Breakfast', value: 1, Icon: Coffee },
  { label: 'Snack', value: 2, Icon: Apple },
  { label: 'Lunch', value: 3, Icon: Sandwich },
  { label: 'Dinner', value: 4, Icon: UtensilsCrossed },
  { label: 'Dessert', value: 5, Icon: Cake },
]

export const categoryLabel = (category) => category?.label ?? null
