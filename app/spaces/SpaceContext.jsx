import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

import spacesApi, { isPersonal } from '../api/spaces'
import AuthContext from '../auth/context'
import { DEFAULT_FAMILY, GUEST_FAMILY_KEY, REQUIRE_LOGIN } from '../config/login'

const CURRENT_KEY = 'currentSpaceId'
const LEGACY_JOINED_KEY = 'legacyFamilyJoined'

const SpaceContext = createContext({ spaces: [], space: null, spaceId: null, loading: true })

// Which spaces the person belongs to, and which one they're looking at. Recipes,
// groceries and the meal plan all follow the current space.
export function SpaceProvider({ children }) {
  const { user } = useContext(AuthContext)
  const [spaces, setSpaces] = useState(null)
  const [currentId, setCurrentId] = useState(null)
  const setup = useRef(false)

  useEffect(() => {
    if (!user?.id) return undefined
    setup.current = false
    AsyncStorage.getItem(CURRENT_KEY).then((saved) => saved && setCurrentId(saved))
    return spacesApi.subscribeToMySpaces(
      user.id,
      (list, fromCache) => {
        setSpaces(list)
        if (!fromCache && !setup.current) {
          setup.current = true
          firstSetup(list).catch((error) => console.warn('Space setup failed', error))
        }
      },
      () => setSpaces((current) => current ?? []),
    )
  }, [user?.id])

  // On the first up-to-date list: make the personal space if missing, and move a phone
  // that used the old shared family into that family's space.
  const firstSetup = async (list) => {
    if (!list.some(isPersonal)) await spacesApi.createPersonalSpace(user)
    if (REQUIRE_LOGIN || (await AsyncStorage.getItem(LEGACY_JOINED_KEY))) return
    const family = (await AsyncStorage.getItem(GUEST_FAMILY_KEY)) || DEFAULT_FAMILY
    const joinedId = await spacesApi.joinLegacyFamily(family, user)
    if (!joinedId) return // not migrated yet; try again next launch
    await AsyncStorage.setItem(LEGACY_JOINED_KEY, 'true')
    switchSpace(joinedId)
  }

  const switchSpace = (spaceId) => {
    setCurrentId(spaceId)
    AsyncStorage.setItem(CURRENT_KEY, spaceId).catch(() => {})
  }

  // Families first (alphabetical), personal last; the current one falls back to the
  // first family, then personal, if it's missing (e.g. after leaving it).
  const sorted = useMemo(
    () =>
      [...(spaces ?? [])].sort(
        (a, b) => Number(isPersonal(a)) - Number(isPersonal(b)) || (a.name ?? '').localeCompare(b.name ?? ''),
      ),
    [spaces],
  )
  const space = sorted.find((s) => s.id === currentId) ?? sorted[0] ?? null

  // Each space has its own name for the person (they may be "Eric" in one, "Dad" in another).
  const nameIn = (s) => s?.members?.[user?.id]?.name ?? user?.name ?? 'Guest'

  const value = {
    spaces: sorted,
    space,
    spaceId: space?.id ?? null,
    loading: spaces === null || !space,
    switchSpace,
    nameIn,
    // The person as the current space knows them; use this for "added by".
    me: { ...user, name: nameIn(space) },
  }

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>
}

export const useSpace = () => useContext(SpaceContext)
