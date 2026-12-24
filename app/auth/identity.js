import AsyncStorage from '@react-native-async-storage/async-storage'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { deleteField, getDocs, query, where, writeBatch } from 'firebase/firestore'

import { auth, db } from '../../firebase'
import { spaceCollection, spaceDoc, spacesRef } from '../api/spaces'
import { getDeviceId } from './preferences'

const CLAIMED_KEY = 'claimedDeviceId'

// Resolves with the signed-in Firebase user, signing in anonymously (no screen, no
// password) when there is none yet. Needs Anonymous sign-in enabled in the console.
const anonymousUser = () =>
  new Promise((resolve, reject) => {
    const stop = onAuthStateChanged(auth, (user) => {
      stop()
      if (user) resolve(user)
      else signInAnonymously(auth).then((cred) => resolve(cred.user), reject)
    })
  })

// The id this phone uses for membership and "added by". Before anonymous sign-in is
// switched on it's a random id kept on the phone; after, it's the Firebase account id.
// If anonymous sign-in fails (not enabled yet, offline on first launch) the phone id is used.
export const getGuestId = async (useAnonymousAuth) => {
  const deviceId = await getDeviceId()
  if (!useAnonymousAuth) return deviceId
  try {
    const user = await anonymousUser()
    await claimDeviceIdentity(deviceId, user.uid)
    return user.uid
  } catch (error) {
    console.warn('Anonymous sign-in failed, using this phone\'s id instead', error?.code)
    return deviceId
  }
}

// One time, when a phone moves from its phone id to a Firebase account id: everything
// that phone's id owned (space memberships, recipes, grocery items, plan entries) moves
// to the new id. Must run before the security rules are deployed.
export const claimDeviceIdentity = async (oldId, newId) => {
  if (oldId === newId || (await AsyncStorage.getItem(CLAIMED_KEY)) === oldId) return

  const spaces = await getDocs(query(spacesRef, where('memberIds', 'array-contains', oldId)))
  for (const space of spaces.docs) {
    const data = space.data()
    const batch = writeBatch(db)
    batch.update(spaceDoc(space.id), {
      memberIds: [...new Set(data.memberIds.map((id) => (id === oldId ? newId : id)))],
      [`members.${newId}`]: data.members?.[oldId] ?? { name: 'Guest' },
      [`members.${oldId}`]: deleteField(),
      ...(data.ownerId === oldId ? { ownerId: newId } : {}),
    })
    for (const name of ['recipes', 'groceryItems', 'mealPlan']) {
      const owned = await getDocs(query(spaceCollection(space.id, name), where('addedBy.id', '==', oldId)))
      owned.docs.forEach((d) => batch.update(d.ref, { 'addedBy.id': newId }))
    }
    await batch.commit()
  }
  await AsyncStorage.setItem(CLAIMED_KEY, oldId)
}
