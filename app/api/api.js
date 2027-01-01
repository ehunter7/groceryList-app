import {
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import { db, storage } from "../../firebase";
import { spaceCollection } from "./spaces";

// One document per recipe: spaces/{spaceId}/recipes/{recipeId} =
//   { recipe: { title, description, category, image, prepTime, cookTime, ingredients,
//     instructions }, createAt, updatedAt?, addedBy: { id, name } }
// Screens get "entries": the document data plus its id.
const recipesRef = (spaceId) => spaceCollection(spaceId, "recipes");

// Uploads an image (a file:// URI from the picker, or a web address) and returns its public
// download URL.
const uploadRecipeImage = async (uri, spaceId) => {
  const response = await fetch(uri);
  if (/^https?:/.test(uri) && !response.ok) throw new Error("Couldn't load the photo");
  const blob = await response.blob();
  const imageRef = ref(storage, `recipes/${spaceId}/${Date.now()}.jpg`);
  await uploadBytes(imageRef, blob, { contentType: "image/jpeg" });
  return getDownloadURL(imageRef);
};

// Photo addresses on these sites stop working after a while, so imported ones are copied.
const TEMPORARY_PHOTO = /^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net|tiktokcdn[\w-]*\.com)\//;

// Only a photo picked on this phone, or one that would expire, needs uploading; saved
// recipes already hold a URL.
const resolveImage = async (image, spaceId) => {
  if (!image) return "";
  if (!/^https?:\/\//.test(image)) return uploadRecipeImage(image, spaceId);
  if (!TEMPORARY_PHOTO.test(image)) return image;
  try {
    return await uploadRecipeImage(image, spaceId);
  } catch (error) {
    // Upload problems are reported by the form; a photo that won't load is left out.
    if (String(error.code).startsWith("storage/")) throw error;
    return "";
  }
};

// Live list of a space's recipes, newest first.
const subscribeToRecipes = (spaceId, onChange, onError) =>
  onSnapshot(
    recipesRef(spaceId),
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => (b.createAt ?? 0) - (a.createAt ?? 0))
      ),
    onError
  );

// `author` ({ id, name }) is shown on the recipe card and decides who may edit it.
// Returns the saved entry.
const addRecipe = async (spaceId, recipe, author) => {
  const image = await resolveImage(recipe.image, spaceId);
  const entry = { recipe: { ...recipe, image }, createAt: Date.now(), addedBy: author };
  const saved = await addDoc(recipesRef(spaceId), entry);
  return { ...entry, id: saved.id };
};

// Replaces one recipe's contents. Returns the saved entry.
const updateRecipe = async (spaceId, entry, recipe) => {
  const image = await resolveImage(recipe.image, spaceId);
  const changes = { recipe: { ...recipe, image }, updatedAt: Date.now() };
  await updateDoc(doc(recipesRef(spaceId), entry.id), changes);
  return { ...entry, ...changes };
};

const deleteRecipe = (spaceId, entryId) => deleteDoc(doc(recipesRef(spaceId), entryId));

// Puts a copy in another space (e.g. from Personal into a family), added by whoever
// copied it. The photo URL is shared, so nothing is uploaded again.
const copyRecipe = (entry, toSpaceId, author) =>
  addDoc(recipesRef(toSpaceId), {
    recipe: entry.recipe,
    createAt: Date.now(),
    addedBy: author,
    ...(entry.addedBy && entry.addedBy.id !== author.id ? { originalAuthor: entry.addedBy } : {}),
  });

// Puts a person's new display name on every recipe they added in a space.
const renameRecipeAuthor = async (spaceId, userId, name) => {
  const snapshot = await getDocs(query(recipesRef(spaceId), where("addedBy.id", "==", userId)));
  if (snapshot.empty) return;
  const batch = writeBatch(db);
  snapshot.docs.forEach((d) => batch.update(d.ref, { "addedBy.name": name }));
  await batch.commit();
};

export default {
  subscribeToRecipes,
  addRecipe,
  updateRecipe,
  deleteRecipe,
  copyRecipe,
  renameRecipeAuthor,
};
