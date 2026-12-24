import "./global.css";
import React, { useEffect, useState } from "react";
import { PortalHost } from "@rn-primitives/portal";
import { onAuthStateChanged } from "firebase/auth";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";

import { auth } from "./firebase";
import { REQUIRE_LOGIN, USE_ANONYMOUS_AUTH } from "./app/config/login";
import ActivityIndicator from "./app/components/ActivityIndicator";
import AuthContext from "./app/auth/context";
import { getGuestId } from "./app/auth/identity";
import { getColorScheme, getDisplayName } from "./app/auth/preferences";
import AuthNavigator from "./app/navigation/AuthNavigator";
import AppNavigator from "./app/navigation/AppNavigator";
import { NAV_THEMES } from "./lib/theme";

export default function App() {
  const [user, setUser] = useState();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const { colorScheme, setColorScheme } = useColorScheme();

  // Restore the light/dark choice made with the header toggle (default: follow the phone).
  useEffect(() => {
    getColorScheme().then((saved) => saved && setColorScheme(saved));
  }, []);

  // Who is using the app. Without login: this phone's id (or its anonymous Firebase
  // account once that's switched on). Which recipes/lists they see is decided by the
  // current space (app/spaces/SpaceContext).
  useEffect(() => {
    if (!REQUIRE_LOGIN) {
      Promise.all([getGuestId(USE_ANONYMOUS_AUTH), getDisplayName()]).then(([id, name]) => {
        setUser({ id, email: null, name: name || "Guest" });
        setCheckingAuth(false);
      });
      return;
    }

    // Login switched on: covers launch (restored session), login, registration and logout.
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const name =
          (await getDisplayName()) || firebaseUser.email?.split("@")[0] || "Guest";
        setUser({ id: firebaseUser.uid, email: firebaseUser.email, name });
      } else {
        setUser(null);
      }
      setCheckingAuth(false);
    });

    return unsubscribe;
  }, []);

  const scheme = colorScheme === "dark" ? "dark" : "light";

  return (
    <SafeAreaProvider>
      <AuthContext.Provider value={{ user, setUser }}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        {checkingAuth ? (
          <ActivityIndicator visible />
        ) : (
          <NavigationContainer theme={NAV_THEMES[scheme]}>
            {user ? <AppNavigator /> : <AuthNavigator />}
          </NavigationContainer>
        )}
        <PortalHost />
      </AuthContext.Provider>
    </SafeAreaProvider>
  );
}
