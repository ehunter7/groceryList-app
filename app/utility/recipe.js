// Recipe times are stored as strings or numbers; anything unparseable counts as 0.
export const minutes = (value) => parseInt(value, 10) || 0

export const totalMinutes = (recipe) => minutes(recipe?.prepTime) + minutes(recipe?.cookTime)
