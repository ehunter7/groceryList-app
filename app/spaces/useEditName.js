import { useContext } from 'react'
import { Alert } from 'react-native'

import API from '../api/api'
import { renameAuthor as renameGroceryAuthor } from '../api/groceries'
import { renameAuthor as renamePlanAuthor } from '../api/mealPlan'
import { isPersonal, renameMember, spaceLabel } from '../api/spaces'
import AuthContext from '../auth/context'
import { saveDisplayName } from '../auth/preferences'
import { promptText } from '../utility/menu'
import { useSpace } from './SpaceContext'

const isGuest = (name) => !name?.trim() || name.trim().toLowerCase() === 'guest'

// Saves the person's name in one space: the member list and everything they already added
// there. Their other spaces keep their names.
const useSaveName = () => {
  const { user, setUser } = useContext(AuthContext)

  return async (space, name) => {
    // The first real name also becomes the starting name in spaces joined later.
    if (isGuest(user.name)) {
      setUser({ ...user, name })
      saveDisplayName(name)
    }
    try {
      await renameMember([space], user.id, name)
    } catch (error) {
      Alert.alert('Could not save your name', 'Check your connection and try again.')
      return
    }
    try {
      await Promise.all([
        API.renameRecipeAuthor(space.id, user.id, name),
        renameGroceryAuthor(space.id, user.id, name),
        renamePlanAuthor(space.id, user.id, name),
      ])
    } catch (error) {
      Alert.alert(
        'Name saved',
        'Some things you added earlier still show your old name. Save your name again to retry.',
      )
    }
  }
}

// Returns editName(space): asks for the person's name in that one space.
export function useEditName() {
  const { nameIn } = useSpace()
  const saveName = useSaveName()

  return (space) => {
    const current = nameIn(space)
    promptText({
      title: `Your name in ${spaceLabel(space)}`,
      message: isPersonal(space)
        ? 'Only you see this one.'
        : 'Shown to this family on recipes, meals and grocery items you add.',
      defaultValue: isGuest(current) ? '' : current,
      onSubmit: (name) => saveName(space, name),
    })
  }
}

// Returns withName(space, action): runs action({ id, name }) as the person, first asking
// for a name if they're still "Guest" in that space. Cancelling doesn't run the action.
export function useWithName() {
  const { user } = useContext(AuthContext)
  const { nameIn } = useSpace()
  const saveName = useSaveName()

  return (space, action) => {
    const current = nameIn(space)
    if (!isGuest(current)) return action({ id: user.id, name: current })

    const ask = (message) =>
      promptText({
        title: "What's your name?",
        message,
        defaultValue: isGuest(user.name) ? '' : user.name,
        submitLabel: 'Continue',
        onSubmit: (name) => {
          if (isGuest(name)) return ask('Please use a name other than "Guest".')
          saveName(space, name)
          action({ id: user.id, name })
        },
      })
    ask(
      isPersonal(space)
        ? 'It goes on what you add. You can change it later in Account.'
        : `${spaceLabel(space)} will see it on what you add. You can change it later in Account.`,
    )
  }
}
