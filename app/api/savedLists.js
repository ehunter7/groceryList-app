import { addDoc, arrayRemove, arrayUnion, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore'

import { spaceCollection } from './spaces'
import { normalizeName } from '../utility/groceryCategories'

// Named sets of items to add to the grocery list again and again ("Weekly basics"):
//   spaces/{spaceId}/savedLists/{listId} = { name, items: [item name], createdAt }
// Aisles aren't stored here: they come from the item history when the items are added.
const listsRef = (spaceId) => spaceCollection(spaceId, 'savedLists')

export const subscribeToSavedLists = (spaceId, onChange, onError) =>
  onSnapshot(
    listsRef(spaceId),
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ),
    onError,
  )

// `names` may repeat an item with different capitals or spacing; the first one is kept.
export const createSavedList = (spaceId, name, names = []) => {
  const items = new Map()
  names.forEach((item) => {
    const key = normalizeName(item)
    if (key && !items.has(key)) items.set(key, item.trim())
  })
  return addDoc(listsRef(spaceId), { name, items: [...items.values()], createdAt: Date.now() })
}

export const renameSavedList = (spaceId, id, name) => updateDoc(doc(listsRef(spaceId), id), { name })

// One item at a time, so two people editing the same list don't undo each other.
export const addSavedItem = (spaceId, id, item) =>
  updateDoc(doc(listsRef(spaceId), id), { items: arrayUnion(item) })
export const removeSavedItem = (spaceId, id, item) =>
  updateDoc(doc(listsRef(spaceId), id), { items: arrayRemove(item) })

export const deleteSavedList = (spaceId, id) => deleteDoc(doc(listsRef(spaceId), id))

export default {
  subscribeToSavedLists,
  createSavedList,
  renameSavedList,
  addSavedItem,
  removeSavedItem,
  deleteSavedList,
}
