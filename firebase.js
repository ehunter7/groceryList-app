import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Firebase web config values are public identifiers, not secrets.
// Access is controlled by Firestore and Storage security rules.
const firebaseConfig = {
  apiKey: "AIzaSyDrrdEIZYq4NfWwN27g8OwVHcMEgSEHcys",
  authDomain: "groceryapp-dev-979f0.firebaseapp.com",
  projectId: "groceryapp-dev-979f0",
  storageBucket: "groceryapp-dev-979f0.appspot.com",
  messagingSenderId: "1006250842533",
  appId: "1:1006250842533:web:06474d333fd7a87976704c",
  measurementId: "G-LFEGC4P0KV",
};

const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

// Persist the session in AsyncStorage so users stay signed in between launches.
// initializeAuth can only run once per app, so reuse the instance on fast refresh.
const auth = isFirstInit
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    })
  : getAuth(app);

const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
