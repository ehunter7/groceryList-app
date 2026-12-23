import AsyncStorage from '@react-native-async-storage/async-storage'

// Small settings remembered on this phone.
const KEYS = {
  deviceId: 'deviceId',
  displayName: 'displayName',
  colorScheme: 'colorScheme',
  recipeLayout: 'recipeLayout',
  showAddedBy: 'groceryShowAddedBy',
  cartCollapsed: 'groceryCartCollapsed',
}

const get = (key) => AsyncStorage.getItem(key).catch(() => null)
const set = (key, value) => AsyncStorage.setItem(key, value).catch(() => {})

// Stable id for this phone while login is off, so recipes know their author.
export const getDeviceId = async () => {
  const existing = await get(KEYS.deviceId)
  if (existing) return existing
  const id = `device-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  await set(KEYS.deviceId, id)
  return id
}

export const getDisplayName = () => get(KEYS.displayName)
export const saveDisplayName = (name) => set(KEYS.displayName, name)

export const getColorScheme = () => get(KEYS.colorScheme)
export const saveColorScheme = (scheme) => set(KEYS.colorScheme, scheme)

export const getRecipeLayout = () => get(KEYS.recipeLayout)
export const saveRecipeLayout = (layout) => set(KEYS.recipeLayout, layout)

export const getShowAddedBy = async () => (await get(KEYS.showAddedBy)) !== 'false'
export const saveShowAddedBy = (show) => set(KEYS.showAddedBy, show ? 'true' : 'false')

export const getCartCollapsed = async () => (await get(KEYS.cartCollapsed)) === 'true'
export const saveCartCollapsed = (collapsed) => set(KEYS.cartCollapsed, collapsed ? 'true' : 'false')
