// One-time copy of the old data into spaces.
//
//   node scripts/migrate-to-spaces.mjs           dry run: shows what would be copied
//   node scripts/migrate-to-spaces.mjs --apply   copies it
//
// Old layout                                   New layout
//   families/{name} { userIds }                  spaces/{legacy_...} type 'family', legacyFamily: name
//   family/{name} { data: [recipe entries] }     spaces/{id}/recipes/{entry.id}
//   groceryLists/{name}/items, /history          spaces/{id}/groceryItems, /groceryHistory
//   mealPlans/{name}/entries                     spaces/{id}/mealPlan
//
// Nothing old is changed or deleted, and documents keep their ids, so running it again
// just rewrites the same copies. Each family gets an invite code. Phones that used a
// family join its space on their next launch; the first one becomes the owner (and can
// edit the old recipes that have no author). Run it before deploying the security rules:
// it reads and writes without signing in.

import { initializeApp } from 'firebase/app'
import { collection, doc, getDoc, getDocs, getFirestore, writeBatch } from 'firebase/firestore'

const APPLY = process.argv.includes('--apply')

const db = getFirestore(
  initializeApp({
    apiKey: 'AIzaSyDrrdEIZYq4NfWwN27g8OwVHcMEgSEHcys',
    authDomain: 'groceryapp-dev-979f0.firebaseapp.com',
    projectId: 'groceryapp-dev-979f0',
  }),
)

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newCode = () =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('')
const spaceIdFor = (family) => `legacy_${family.replace(/[^A-Za-z0-9_-]/g, '_')}`
const docsOf = async (...path) => (await getDocs(collection(db, ...path))).docs

// Collects writes and commits them in batches of up to 500 (Firestore's limit).
const writes = []
const set = (ref, data) => writes.push([ref, data])
const commit = async () => {
  for (let i = 0; i < writes.length; i += 500) {
    const batch = writeBatch(db)
    writes.slice(i, i + 500).forEach(([ref, data]) => batch.set(ref, data))
    await batch.commit()
  }
}

const families = new Map((await docsOf('families')).map((d) => [d.id, d.data()]))
const recipeDocs = new Map((await docsOf('family')).map((d) => [d.id, d.data().data ?? []]))
const names = [...new Set([...families.keys(), ...recipeDocs.keys()])].sort()

console.log(`${APPLY ? 'Copying' : 'Dry run (nothing is written)'}: ${names.length} families found\n`)

for (const name of names) {
  const spaceId = spaceIdFor(name)
  const existing = await getDoc(doc(db, 'spaces', spaceId))
  const recipes = recipeDocs.get(name) ?? []
  const items = await docsOf('groceryLists', name, 'items')
  const history = await docsOf('groceryLists', name, 'history')
  const plan = await docsOf('mealPlans', name, 'entries')
  if (!recipes.length && !items.length && !plan.length && !families.has(name)) continue

  const userIds = families.get(name)?.userIds ?? []
  const unowned = recipes.filter((entry) => !entry.addedBy?.id).length

  if (existing.exists()) {
    console.log(`• "${name}" → spaces/${spaceId} (already copied; refreshing its data)`)
  } else {
    const code = newCode()
    console.log(`• "${name}" → spaces/${spaceId}, invite code ${code.slice(0, 3)}-${code.slice(3)}`)
    set(doc(db, 'spaces', spaceId), {
      name,
      type: 'family',
      ownerId: null,
      memberIds: userIds,
      members: Object.fromEntries(userIds.map((id) => [id, { name: 'Member' }])),
      inviteCode: code,
      legacyFamily: name,
      createdAt: Date.now(),
    })
    set(doc(db, 'inviteCodes', code), { spaceId, createdAt: Date.now() })
  }
  console.log(
    `    ${recipes.length} recipes (${unowned} without an author), ${items.length} grocery items, ` +
      `${history.length} remembered items, ${plan.length} meal plan entries, ${userIds.length} login accounts`,
  )

  for (const entry of recipes) {
    const { id, data, ...rest } = entry
    set(doc(db, 'spaces', spaceId, 'recipes', String(id)), rest)
  }
  items.forEach((d) => set(doc(db, 'spaces', spaceId, 'groceryItems', d.id), d.data()))
  history.forEach((d) => set(doc(db, 'spaces', spaceId, 'groceryHistory', d.id), d.data()))
  plan.forEach((d) =>
    set(doc(db, 'spaces', spaceId, 'mealPlan', d.id), { ...d.data(), recipeId: String(d.data().recipeId) }),
  )
}

if (APPLY) {
  await commit()
  console.log(`\nDone: ${writes.length} documents written.`)
} else {
  console.log(`\n${writes.length} documents would be written. Run again with --apply to copy.`)
}
process.exit(0)
