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

// Returns editName(space): asks for the person's name in that one space, then updates the
// member list and everything they already added there. Their other spaces keep their names.
export function useEditName() {
  const { user, setUser } = useContext(AuthContext)
  const { nameIn } = useSpace()

  return (space) => {
    const current = nameIn(space)
    promptText({
      title: `Your name in ${spaceLabel(space)}`,
      message: isPersonal(space)
        ? 'Only you see this one.'
        : 'Shown to this family on recipes, meals and grocery items you add.',
      defaultValue: current === 'Guest' ? '' : current,
      onSubmit: async (name) => {
        // The first real name also becomes the starting name in spaces joined later.
        if (user.name === 'Guest') {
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
      },
    })
  }
}
