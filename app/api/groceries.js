import {

  deleteDoc,
  deleteField,
  doc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase'
import { spaceCollection } from './spaces'
import { guessCategory, normalizeName } from '../utility/groceryCategories'

// One shared list per space: spaces/{spaceId}/groceryItems/{itemId}.
// One document per item, so two people editing at once never overwrite each other.
const itemsRef = (family) => spaceCollection(family, 'groceryItems')

// Everything the family has ever put on the list, kept after items are cleared:
// spaces/{spaceId}/groceryHistory/{normalized name} = { name, category, count, lastUsed }.
// Powers suggestions while typing and remembers each item's aisle.
const historyRef = (family) => spaceCollection(family, 'groceryHistory')
const historyDoc = (family, name) => doc(historyRef(family), encodeURIComponent(normalizeName(name)))

// Calls onChange with the family's items whenever anyone changes the list.
export const subscribeToItems = (family, onChange, onError) =>
  onSnapshot(
    query(itemsRef(family), orderBy('createdAt', 'asc')),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )

// Calls onChange with the family's item history whenever it changes.
export const subscribeToHistory = (family, onChange, onError) =>
  onSnapshot(
    historyRef(family),
    (snapshot) => onChange(snapshot.docs.map((d) => d.data())),
    onError,
  )

// Remembers an item (and its aisle) in the history; `used` counts it as added again.
const remember = (batch, family, name, category, used) =>
  batch.set(
    historyDoc(family, name),
    { name, category, lastUsed: Date.now(), ...(used ? { count: increment(1) } : {}) },
    { merge: true },
  )

// Adds names to the list. A name already on the list is not duplicated: if it was
// checked off it goes back to unchecked, credited to whoever added it this time. A name
// added before keeps the aisle it had (from `history`, a Map of normalized name ->
// { category }); otherwise the aisle is guessed. `names` holds strings or
// { name, ...fields } (e.g. recipeTitle); `extra` (e.g. addedBy) goes on every item
// added or put back. Returns how many that was.
export const addItems = async (family, names, existingItems, extra = {}, history = new Map()) => {
  const byName = new Map(existingItems.map((item) => [normalizeName(item.name), item]))
  const batch = writeBatch(db)
  let changed = 0

  for (const entry of names) {
    const { name: raw, ...fields } = typeof entry === 'string' ? { name: entry } : entry
    const name = raw.trim()
    if (!name) continue
    const key = normalizeName(name)
    const existing = byName.get(key)

    if (existing) {
      if (existing.checked) {
        // Counts as a new addition, so an old recipe label goes too.
        batch.update(doc(itemsRef(family), existing.id), {
          checked: false,
          recipeTitle: deleteField(),
          ...extra,
          ...fields,
        })
        remember(batch, family, existing.name, existing.category, true)
        changed++
      }
      continue
    }

    const category = history.get(key)?.category || guessCategory(name)
    const item = {
      name,
      category,
      checked: false,
      createdAt: Date.now() + changed, // keeps the order of a batch
      ...extra,
      ...fields,
    }
    batch.set(doc(itemsRef(family)), item)
    remember(batch, family, name, category, true)
    byName.set(key, item)
    changed++
  }

  if (changed) await batch.commit()
  return changed
}

// Puts items that are on the list but missing from the history into it (items added
// before history existed), so they're suggested later too.
export const rememberItems = async (family, items) => {
  if (!items.length) return
  const batch = writeBatch(db)
  items.forEach((item) => remember(batch, family, item.name, item.category, false))
  await batch.commit()
}

// checkedAt records when an item went in the cart, which lists the newest first.
const checkedFields = (checked) => (checked ? { checked, checkedAt: Date.now() } : { checked })

export const setChecked = (family, id, checked) => updateDoc(doc(itemsRef(family), id), checkedFields(checked))

export const renameItem = async (family, item, name) => {
  const batch = writeBatch(db)
  batch.update(doc(itemsRef(family), item.id), { name: name.trim() })
  remember(batch, family, name.trim(), item.category, false)
  await batch.commit()
}

// Moving an item to another aisle also remembers that aisle for next time.
export const setCategory = async (family, item, category) => {
  const batch = writeBatch(db)
  batch.update(doc(itemsRef(family), item.id), { category })
  remember(batch, family, item.name, category, false)
  await batch.commit()
}

export const removeItem = (family, id) => deleteDoc(doc(itemsRef(family), id))

export const setAllChecked = async (family, items, checked) => {
  const batch = writeBatch(db)
  const fields = checkedFields(checked)
  items.filter((item) => item.checked !== checked).forEach((item) => {
    batch.update(doc(itemsRef(family), item.id), fields)
  })
  await batch.commit()
}

export const clearChecked = async (family, items) => {
  const batch = writeBatch(db)
  items.filter((item) => item.checked).forEach((item) => batch.delete(doc(itemsRef(family), item.id)))
  await batch.commit()
}

// Puts a person's new display name on every item they added.
export const renameAuthor = async (family, userId, name) => {
  const snapshot = await getDocs(query(itemsRef(family), where('addedBy.id', '==', userId)))
  if (snapshot.empty) return
  const batch = writeBatch(db)
  snapshot.docs.forEach((d) => batch.update(d.ref, { 'addedBy.name': name }))
  await batch.commit()
}

export default {
  subscribeToItems,
  subscribeToHistory,
  addItems,
  rememberItems,
  setChecked,
  renameItem,
  setCategory,
  removeItem,
  setAllChecked,
  clearChecked,
}
