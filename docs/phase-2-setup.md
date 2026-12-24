# Phase 2 setup: spaces, invite codes and security

The app code works now without any console changes. These steps lock the data down and
need the Firebase console, so do them once you can sign in to Google again.

## Now (no console needed)

1. Copy the old data into spaces. Dry run first, then for real:

   ```powershell
   node scripts/migrate-to-spaces.mjs
   node scripts/migrate-to-spaces.mjs --apply
   ```

   Nothing old is changed or deleted, and running it again is safe.

2. Open the app on each phone. Each phone joins the family it used before
   (`highbeam@dev.com` unless it was switched), and the first phone to do so becomes that
   family's owner, which lets it edit the old recipes that have no author.

## Once you can sign in to Firebase

Do these in order. Steps 2 and 3 must happen before step 4, or phones get locked out.

1. **Turn on anonymous sign-in.** Firebase console → project `groceryapp-dev-979f0` →
   Build → Authentication → Sign-in method → Add new provider → Anonymous → Enable.
   (Email/Password should already be on for the old accounts.)
2. **Switch the app over.** In `app/config/login.js` set `USE_ANONYMOUS_AUTH = true`.
3. **Open the app on every phone once.** Each phone signs in invisibly and moves its old
   phone id (memberships, recipes, grocery items, plan entries) to its new account id.
4. **Deploy the security rules** from this folder:

   ```powershell
   npx firebase-tools login
   ```

   ```powershell
   npx firebase-tools deploy --only firestore:rules,storage
   ```

   The storage part needs the Blaze plan; until then deploy only Firestore:

   ```powershell
   npx firebase-tools deploy --only firestore:rules
   ```

After step 4 only members can read or change a space, invite codes are needed to join,
only authors can edit or delete their recipes, and the old collections are closed.

## Optional: photos

Upgrade the project to Blaze (Usage and billing → Modify plan) and set a budget alert.
The existing `appspot.com` bucket keeps its no-cost usage level.
