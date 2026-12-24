import {
  addDoc,

  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase'
import { spaceCollection } from './spaces'

// One shared plan per space: spaces/{spaceId}/mealPlan/{entryId}, one document per
// recipe on a day, so several people can plan at once.
const entriesRef = (family) => spaceCollection(family, 'mealPlan')

export const subscribeToPlan = (family, onChange, onError) =>
  onSnapshot(
    query(entriesRef(family), orderBy('date', 'asc')),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )

// `recipe` is a list entry ({ id, recipe: {...} }); title and photo are copied so the
// plan still reads well if the recipe changes later.
export const addToPlan = (family, day, recipeEntry, user) =>
  addDoc(entriesRef(family), {
    date: day,
    recipeId: recipeEntry.id,
    recipeTitle: recipeEntry.recipe.title,
    recipeImage: recipeEntry.recipe.image || '',
    addedBy: { id: user.id, name: user.name },
    createdAt: Date.now(),
  })

export const removeFromPlan = (family, entryId) => deleteDoc(doc(entriesRef(family), entryId))

export default { subscribeToPlan, addToPlan, removeFromPlan }

// Puts a person's new display name on every plan entry they added.
export const renameAuthor = async (family, userId, name) => {
  const snapshot = await getDocs(query(entriesRef(family), where('addedBy.id', '==', userId)))
  if (snapshot.empty) return
  const batch = writeBatch(db)
  snapshot.docs.forEach((d) => batch.update(d.ref, { 'addedBy.name': name }))
  await batch.commit()
}
