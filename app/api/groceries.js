import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase'
import { guessCategory, normalizeName } from '../utility/groceryCategories'

// One shared list per family: groceryLists/{family}/items/{itemId}.
// One document per item, so two people editing at once never overwrite each other.
const itemsRef = (family) => collection(db, 'groceryLists', family, 'items')

// Calls onChange with the family's items whenever anyone changes the list.
export const subscribeToItems = (family, onChange, onError) =>
  onSnapshot(
    query(itemsRef(family), orderBy('createdAt', 'asc')),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )

// Adds names to the list. A name already on the list is not duplicated: if it was
// checked off it goes back to unchecked. New items get their aisle guessed from the name.
// Returns how many items were added or put back.
export const addItems = async (family, names, existingItems, extra = {}) => {
  const byName = new Map(existingItems.map((item) => [normalizeName(item.name), item]))
  const batch = writeBatch(db)
  let changed = 0

  for (const raw of names) {
    const name = raw.trim()
    if (!name) continue
    const key = normalizeName(name)
    const existing = byName.get(key)

    if (existing) {
      if (existing.checked) {
        batch.update(doc(itemsRef(family), existing.id), { checked: false })
        changed++
      }
      continue
    }

    const item = {
      name,
      category: guessCategory(name),
      checked: false,
      createdAt: Date.now() + changed, // keeps the order of a batch
      ...extra,
    }
    batch.set(doc(itemsRef(family)), item)
    byName.set(key, item)
    changed++
  }

  if (changed) await batch.commit()
  return changed
}

export const setChecked = (family, id, checked) => updateDoc(doc(itemsRef(family), id), { checked })

export const setCategory = (family, id, category) => updateDoc(doc(itemsRef(family), id), { category })

export const removeItem = (family, id) => deleteDoc(doc(itemsRef(family), id))

export const setAllChecked = async (family, items, checked) => {
  const batch = writeBatch(db)
  items.filter((item) => item.checked !== checked).forEach((item) => {
    batch.update(doc(itemsRef(family), item.id), { checked })
  })
  await batch.commit()
}

export const clearChecked = async (family, items) => {
  const batch = writeBatch(db)
  items.filter((item) => item.checked).forEach((item) => batch.delete(doc(itemsRef(family), item.id)))
  await batch.commit()
}

export default { subscribeToItems, addItems, setChecked, setCategory, removeItem, setAllChecked, clearChecked }
