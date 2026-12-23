import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import { auth, db, storage } from "../../firebase";

// TODO: "family" holds each family's recipes as one array; this is restructured in phase 2.
const recipeRef = collection(db, "family");
const familiesRef = collection(db, "families");

// Uploads a local image (file:// URI from the picker) and returns its public download URL.
const uploadRecipeImage = async (uri, family) => {
  const response = await fetch(uri);
  const blob = await response.blob();
  const imageRef = ref(storage, `recipes/${family}/${Date.now()}.jpg`);
  await uploadBytes(imageRef, blob, { contentType: "image/jpeg" });
  return getDownloadURL(imageRef);
};

const getRecipes = async (family) => {
  const snapshot = await getDoc(doc(recipeRef, family));
  return snapshot.exists() ? snapshot.data().data ?? [] : [];
};

const addRecipe = async (recipe, family) => {
  const image = recipe.image
    ? await uploadRecipeImage(recipe.image, family)
    : "";
  const date = Date.now();
  const entry = {
    id: date,
    recipe: { ...recipe, image },
    createAt: date,
  };

  // arrayUnion appends atomically, so two people saving at once don't overwrite each other.
  await setDoc(
    doc(recipeRef, family),
    { data: arrayUnion(entry) },
    { merge: true }
  );

  return getRecipes(family);
};

//----------Families------------------
const createFamilyForNewUser = (user) =>
  setDoc(doc(familiesRef, user.email), {
    name: user.email,
    password: user.email,
    userIds: [user.uid],
  });

// Joins an existing family when the password matches, or creates it when the name is free.
// Throws instead of modifying anything when the password is wrong.
const addFamily = async (family) => {
  const user = auth.currentUser;
  const familyDoc = doc(familiesRef, family.name);
  const snapshot = await getDoc(familyDoc);

  if (snapshot.exists()) {
    if (snapshot.data().password !== family.password) {
      throw new Error("Invalid family name or password");
    }
    // With login switched off there is no signed-in user to record.
    if (user) await updateDoc(familyDoc, { userIds: arrayUnion(user.uid) });
  } else {
    await setDoc(familyDoc, { ...family, userIds: user ? [user.uid] : [] });
  }

  return family.name;
};

const getFamily = async (userId) => {
  const snapshot = await getDocs(
    query(familiesRef, where("userIds", "array-contains", userId))
  );
  return snapshot.docs.map((familyDoc) => familyDoc.id);
};

export default {
  getRecipes,
  addRecipe,
  createFamilyForNewUser,
  addFamily,
  getFamily,
};
