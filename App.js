import "./global.css";
import React, { useEffect, useState } from "react";
import { PortalHost } from "@rn-primitives/portal";
import { onAuthStateChanged } from "firebase/auth";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { auth } from "./firebase";
import {
  DEFAULT_FAMILY,
  GUEST_FAMILY_KEY,
  REQUIRE_LOGIN,
} from "./app/config/login";
import api from "./app/api/api";
import ActivityIndicator from "./app/components/ActivityIndicator";
import AuthContext from "./app/auth/context";
import { getColorScheme, getDeviceId, getDisplayName } from "./app/auth/preferences";
import AuthNavigator from "./app/navigation/AuthNavigator";
import AppNavigator from "./app/navigation/AppNavigator";
import { NAV_THEMES } from "./lib/theme";

export default function App() {
  const [user, setUser] = useState();
  const [recipes, setRecipes] = useState([]);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const { colorScheme, setColorScheme } = useColorScheme();

  // Restore the light/dark choice made with the header toggle (default: follow the phone).
  useEffect(() => {
    getColorScheme().then((saved) => saved && setColorScheme(saved));
  }, []);

  // Single source of truth for sign-in: covers app launch (restored session),
  // login, registration and logout.
  useEffect(() => {
    if (!REQUIRE_LOGIN) {
      Promise.all([
        AsyncStorage.getItem(GUEST_FAMILY_KEY).catch(() => null),
        getDeviceId(),
        getDisplayName(),
      ]).then(([family, id, name]) => {
        setUser({ id, email: null, name: name || "Guest", family: family || DEFAULT_FAMILY });
        setCheckingAuth(false);
      });
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const families = await api.getFamily(firebaseUser.uid);
        let family = families[0];
        // New accounts (and older accounts that never got one) start with their own family.
        if (!family) {
          await api.createFamilyForNewUser(firebaseUser);
          family = firebaseUser.email;
        }
        const name = (await getDisplayName()) || firebaseUser.email.split("@")[0];
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email,
          name,
          family,
        });
      } else {
        setUser(null);
        setRecipes([]);
      }
      setCheckingAuth(false);
    });

    return unsubscribe;
  }, []);

  const scheme = colorScheme === "dark" ? "dark" : "light";

  return (
    <SafeAreaProvider>
      <AuthContext.Provider value={{ user, setUser, recipes, setRecipes }}>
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
