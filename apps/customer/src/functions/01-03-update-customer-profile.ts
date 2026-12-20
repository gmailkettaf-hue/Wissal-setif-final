import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { customerAuth, customerDb, customerProfilesCollection } from "../firebase";

export type CustomerProfileUpdate = {
  displayName: string;
  phoneNumber: string;
};

export async function updateCustomerProfile(uid: string, profile: CustomerProfileUpdate) {
  if (!uid || customerAuth.currentUser?.uid !== uid) {
    throw new Error("لا يمكنك تعديل ملف حساب آخر.");
  }

  const displayName = profile.displayName.trim();
  const phoneNumber = profile.phoneNumber.trim();

  if (!displayName) throw new Error("الاسم مطلوب.");
  if (displayName.length > 100) throw new Error("الاسم طويل جداً.");
  if (phoneNumber.length > 30) throw new Error("رقم الهاتف طويل جداً.");

  await setDoc(doc(customerDb, customerProfilesCollection, uid), {
    uid,
    displayName,
    phoneNumber,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}
