import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { customerDb, customerProfilesCollection } from "../firebase";

export type CustomerProfileUpdate = { displayName: string; phoneNumber: string };

export async function updateCustomerProfile(uid: string, profile: CustomerProfileUpdate) {
  const displayName = profile.displayName.trim();
  const phoneNumber = profile.phoneNumber.trim();
  if (!uid) throw new Error("جلسة العميل غير صالحة.");
  if (!displayName) throw new Error("الاسم مطلوب.");
  await setDoc(doc(customerDb, customerProfilesCollection, uid), {
    uid, displayName, phoneNumber, updatedAt: serverTimestamp(),
  }, { merge: true });
}