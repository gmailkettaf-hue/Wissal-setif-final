import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { customerDb, customerProfilesCollection } from "../firebase";

/**
 * Ensures that the signed-in customer has a profile document.
 * Existing non-empty values are never overwritten; only missing or empty
 * fields are repaired from Firebase Authentication.
 */
export async function ensureCustomerProfile(user: User) {
  if (!user.uid) throw new Error("تعذر تحديد حساب العميل.");

  const profileRef = doc(customerDb, customerProfilesCollection, user.uid);
  const snapshot = await getDoc(profileRef);

  const authDefaults: Record<string, string> = {
    uid: user.uid,
    email: user.email ?? "",
    displayName: user.displayName ?? "",
    phoneNumber: user.phoneNumber ?? "",
    photoURL: user.photoURL ?? "",
  };

  if (!snapshot.exists()) {
    await setDoc(profileRef, {
      ...authDefaults,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profileRef;
  }

  const existing = snapshot.data();
  const repair: Record<string, unknown> = {};

  for (const [field, fallback] of Object.entries(authDefaults)) {
    const current = existing[field];
    if ((current === undefined || current === null || current === "") && fallback !== "") {
      repair[field] = fallback;
    }
  }

  if (Object.keys(repair).length > 0) {
    repair.updatedAt = serverTimestamp();
    await setDoc(profileRef, repair, { merge: true });
  }

  return profileRef;
}
