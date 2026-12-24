import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase'

// A "space" holds its own recipes, grocery list and meal plan:
//   spaces/{spaceId} = { name, type: 'personal' | 'family', ownerId, memberIds: [uid],
//                        members: { uid: { name } }, inviteCode?, legacyFamily?, createdAt }
//   spaces/{spaceId}/recipes | groceryItems | groceryHistory | mealPlan
// Everyone has one personal space (only them); families are spaces shared by invite code.
// inviteCodes/{code} = { spaceId } lets someone with the code find the family to join.
export const spacesRef = collection(db, 'spaces')
export const spaceDoc = (spaceId) => doc(spacesRef, spaceId)
export const spaceCollection = (spaceId, name) => collection(db, 'spaces', spaceId, name)
const inviteCodesRef = collection(db, 'inviteCodes')

// No 0/O or 1/I/L, so codes are easy to read out loud.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newCode = () =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('')

// Codes are stored as "K7P4QX" and shown as "K7P-4QX"; typing either works.
export const normalizeCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const formatCode = (code = '') => (code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code)

export const isPersonal = (space) => space?.type === 'personal'
export const spaceLabel = (space) => (isPersonal(space) ? 'Personal' : space?.name ?? '')

// Live list of every space the person belongs to. `fromCache` tells the caller the
// list may be incomplete (offline), so it doesn't create a second personal space.
export const subscribeToMySpaces = (userId, onChange, onError) =>
  onSnapshot(
    query(spacesRef, where('memberIds', 'array-contains', userId)),
    { includeMetadataChanges: true },
    (snapshot) =>
      onChange(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
        snapshot.metadata.fromCache,
      ),
    onError,
  )

export const createPersonalSpace = (user) =>
  setDoc(spaceDoc(`personal_${user.id}`), {
    name: 'Personal',
    type: 'personal',
    ownerId: user.id,
    memberIds: [user.id],
    members: { [user.id]: { name: user.name } },
    createdAt: Date.now(),
  })

// Starts a family with the person as its first member and owner. Returns its id.
export const createFamily = async (name, user) => {
  const ref = doc(spacesRef)
  const code = newCode()
  const batch = writeBatch(db)
  batch.set(ref, {
    name: name.trim(),
    type: 'family',
    ownerId: user.id,
    memberIds: [user.id],
    members: { [user.id]: { name: user.name } },
    inviteCode: code,
    createdAt: Date.now(),
  })
  batch.set(doc(inviteCodesRef, code), { spaceId: ref.id, createdAt: Date.now() })
  await batch.commit()
  return ref.id
}

const addMember = (spaceId, user, extra = {}) =>
  updateDoc(spaceDoc(spaceId), {
    memberIds: arrayUnion(user.id),
    [`members.${user.id}`]: { name: user.name },
    ...extra,
  })

// Joins the family an invite code belongs to. Returns its id.
export const joinWithCode = async (rawCode, user) => {
  const code = normalizeCode(rawCode)
  if (code.length !== 6) throw new Error('Invite codes have 6 letters and numbers, like K7P-4QX.')
  const invite = await getDoc(doc(inviteCodesRef, code))
  if (!invite.exists()) throw new Error("That code didn't match a family. Check it and try again.")
  const { spaceId } = invite.data()
  // joinCode lets the security rules check the person really had the code.
  await addMember(spaceId, user, { joinCode: code })
  return spaceId
}

// Swaps a family's invite code, so the old one stops working.
export const resetInviteCode = async (space) => {
  const code = newCode()
  const batch = writeBatch(db)
  if (space.inviteCode) batch.delete(doc(inviteCodesRef, space.inviteCode))
  batch.set(doc(inviteCodesRef, code), { spaceId: space.id, createdAt: Date.now() })
  batch.update(spaceDoc(space.id), { inviteCode: code })
  await batch.commit()
  return code
}

// Leaving, or being removed by another member. The family's data stays for the others.
export const removeMember = (spaceId, memberId) =>
  updateDoc(spaceDoc(spaceId), {
    memberIds: arrayRemove(memberId),
    [`members.${memberId}`]: deleteField(),
  })

export const renameSpace = (spaceId, name) => updateDoc(spaceDoc(spaceId), { name: name.trim() })

// Shows a person's new name in the member list of each of their spaces.
export const renameMember = (spaces, userId, name) =>
  Promise.all(spaces.map((space) => updateDoc(spaceDoc(space.id), { [`members.${userId}.name`]: name })))

// Phones that used the old shared "family" (before spaces) join the space the migration
// script made from it. The first to arrive becomes its owner, if it has none.
// Returns the space id, or null when there's no such space (migration not run yet).
export const joinLegacyFamily = async (family, user) => {
  const snapshot = await getDocs(query(spacesRef, where('legacyFamily', '==', family), limit(1)))
  if (snapshot.empty) return null
  const space = snapshot.docs[0]
  const { memberIds = [], ownerId } = space.data()
  if (!memberIds.includes(user.id)) {
    await addMember(space.id, user, ownerId ? {} : { ownerId: user.id })
  }
  return space.id
}

export default {
  subscribeToMySpaces,
  createPersonalSpace,
  createFamily,
  joinWithCode,
  resetInviteCode,
  removeMember,
  renameSpace,
  renameMember,
  joinLegacyFamily,
}
