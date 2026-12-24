# Getting the app on TestFlight

Builds run on Expo's servers, so no Mac is needed. You need an Expo account
(https://expo.dev/signup) and a paid Apple Developer membership.

## First build

1. Sign in to Expo:

   ```powershell
   npx eas-cli@latest login
   ```

2. Link this folder to an Expo project. This adds a project id to `app.json`; commit it.

   ```powershell
   npx eas-cli@latest init
   ```

3. Build and send it to TestFlight:

   ```powershell
   npx eas-cli@latest build --platform ios --profile production --auto-submit
   ```

   Sign in with your Apple ID when asked, and accept the suggested answers so Expo creates
   the certificate, profile and App Store Connect key. Skip push notifications.

If "Groceries" is taken on the App Store, Expo picks a similar name, which can be changed in
App Store Connect. The name under the icon stays "Groceries".

## Testers

In App Store Connect → the app → TestFlight. Internal testers (people added under Users and
Access) can install once Apple finishes processing. External testers need Apple's review of
the first build. Builds expire after 90 days.

Until the security rules are deployed (see [phase-2-setup.md](phase-2-setup.md)), the
database is open to anyone, so keep testing to family.

## Moving from Expo Go

The TestFlight app starts fresh, with only a personal space. Open it once, then:

```powershell
node scripts/move-phone.mjs
```

That lists every install, newest first. Dry run the move, then add `--apply`:

```powershell
node scripts/move-phone.mjs --from OLD_ID --to NEW_ID
```

## Later builds

Repeat step 3. Build numbers go up by themselves; change `version` in `app.json` for a new
release.
