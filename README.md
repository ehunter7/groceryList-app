# grocery-app

Family recipe book and shared grocery list for iPhone, built with Expo (SDK 58), Firebase and
[react-native-reusables](https://reactnativereusables.com) (shadcn/ui for React Native).

## Run it

Needs Node 22.13 or newer.

```bash
npm install
npx expo start --tunnel
```

Scan the QR code with the iPhone camera to open the app in Expo Go.

## Layout

- `App.js` – app entry: auth/guest user, navigation, theme
- `app/screens` – screens (recipes, recipe details, add recipe, groceries, account, family)
- `app/api` – Firestore access (`api.js` for recipes and families, `groceries.js` for the list)
- `components/ui` – shadcn components; add more with `npx @react-native-reusables/cli@latest add <name>`
- `global.css`, `tailwind.config.js`, `lib/theme.ts` – theme colors
- `app/config/login.js` – `REQUIRE_LOGIN` switch (login is off while testing)
