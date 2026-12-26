import { Alert } from 'react-native'

import groceries from '../api/groceries'
import { useSpace } from '../spaces/SpaceContext'
import { useWithName } from '../spaces/useEditName'
import { useGroceries } from './GroceryContext'

// Returns addToList(names, onStart): puts items on the current space's grocery list,
// asking a "Guest" for their name first. onStart runs once the items are on their way
// (not if they cancel). Items keep the aisle they had before.
export function useAddToList() {
  const { space, spaceId } = useSpace()
  const { items, history } = useGroceries()
  const withName = useWithName()

  return (names, onStart) =>
    withName(space, (addedBy) => {
      onStart?.()
      groceries
        .addItems(spaceId, names, items, { addedBy }, history)
        .catch(() => Alert.alert('Could not update the list', 'Check your connection and try again.'))
    })
}
