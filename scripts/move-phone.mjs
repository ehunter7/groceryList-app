// Moves a person from one install of the app to another (e.g. Expo Go → TestFlight).
// Each install has its own id, so a new one starts without the old one's recipes.
//
//   node scripts/move-phone.mjs                                  lists every install
//   node scripts/move-phone.mjs --from OLD --to NEW              dry run
//   node scripts/move-phone.mjs --from OLD --to NEW --apply      moves it
//
// Open the app once on the new install first, so it has an id and a personal space.
// Families: the new install joins them, and takes over ownership and everything the old
// one added. The old install stays a member; remove it in the app when it's not needed.
// Personal space: its contents are copied, and the old copy stays where it is.
// Run it before deploying the security rules: it reads and writes without signing in.

import { initializeApp } from 'firebase/app'
import { arrayUnion, collection, doc, getDoc, getDocs, getFirestore, writeBatch } from 'firebase/firestore'

const arg = (name) => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : undefined
}
const APPLY = process.argv.includes('--apply')
const from = arg('--from')
const to = arg('--to')

const db = getFirestore(
  initializeApp({
    apiKey: 'AIzaSyDrrdEIZYq4NfWwN27g8OwVHcMEgSEHcys',
    authDomain: 'groceryapp-dev-979f0.firebaseapp.com',
    projectId: 'groceryapp-dev-979f0',
  }),
)

const COLLECTIONS = ['recipes', 'groceryItems', 'groceryHistory', 'mealPlan', 'savedLists']
const spaces = (await getDocs(collection(db, 'spaces'))).docs.map((d) => ({ id: d.id, ...d.data() }))
const docsIn = async (spaceId, name) => (await getDocs(collection(db, 'spaces', spaceId, name))).docs
const quit = (message) => {
  console.log(message)
  process.exit(message.startsWith('Problem') ? 1 : 0)
}

if (!from && !to) {
  const installs = spaces.filter((s) => s.type === 'personal').sort((a, b) => b.createdAt - a.createdAt)
  console.log('Installs, newest first:\n')
  for (const s of installs) {
    const families = spaces.filter((f) => f.type === 'family' && f.memberIds?.includes(s.ownerId))
    const names = [...new Set([s, ...families].map((f) => f.members?.[s.ownerId]?.name).filter(Boolean))]
    console.log(`• ${s.ownerId}\n    ${names.join(' / ')}, first opened ${new Date(s.createdAt).toLocaleString()}`)
    console.log(`    families: ${families.map((f) => f.name).join(', ') || 'none'}`)
  }
  quit('')
}
if (!from || !to || from === to) quit('Problem: give two different ids, --from OLD --to NEW.')

const mine = spaces.filter((s) => s.memberIds?.includes(from))
const newPersonal = spaces.find((s) => s.type === 'personal' && s.ownerId === to)
if (!mine.length) quit(`Problem: no install has the id ${from}.`)
if (!newPersonal) quit(`Problem: ${to} has no personal space yet. Open the app on it first.`)

const writes = []
console.log(`${APPLY ? 'Moving' : 'Dry run (nothing is written)'}: ${from} → ${to}\n`)

for (const space of mine) {
  const oldName = space.members?.[from]?.name ?? 'Guest'
  const target = space.type === 'personal' ? newPersonal : space
  const newName = target.members?.[to]?.name
  const name = !newName || newName === 'Guest' ? oldName : newName
  let count = 0

  if (space.type === 'personal') {
    for (const c of COLLECTIONS) {
      for (const d of await docsIn(space.id, c)) {
        const data = d.data()
        if (data.addedBy?.id === from) data.addedBy = { ...data.addedBy, id: to }
        const ref = doc(db, 'spaces', newPersonal.id, c, d.id)
        // Already there from an earlier run (and maybe edited since): leave it alone.
        if ((await getDoc(ref)).exists()) continue
        writes.push((batch) => batch.set(ref, data))
        count += 1
      }
    }
    console.log(`• Personal: ${count} things copied, name "${name}"`)
  } else {
    for (const c of COLLECTIONS) {
      for (const d of await docsIn(space.id, c)) {
        if (d.data().addedBy?.id !== from) continue
        writes.push((batch) => batch.update(d.ref, { 'addedBy.id': to }))
        count += 1
      }
    }
    const owner = space.ownerId === from
    console.log(`• ${space.name}: ${count} things reassigned, name "${name}"${owner ? ', becomes owner' : ''}`)
  }

  writes.push((batch) =>
    batch.update(doc(db, 'spaces', target.id), {
      memberIds: arrayUnion(to),
      [`members.${to}`]: { name },
      ...(space.ownerId === from && target === space ? { ownerId: to } : {}),
    }),
  )
}

if (APPLY) {
  for (let i = 0; i < writes.length; i += 500) {
    const batch = writeBatch(db)
    writes.slice(i, i + 500).forEach((write) => write(batch))
    await batch.commit()
  }
  console.log(`\nDone: ${writes.length} changes written.`)
} else {
  console.log(`\n${writes.length} changes would be written. Run again with --apply to move.`)
}
process.exit(0)
