import { customerApi, getCustomerSession } from "../api";

export type CustomerProfileUpdate = {
  displayName: string;
  phoneNumber: string;
};

export async function updateCustomerProfile(uid: string, profile: CustomerProfileUpdate) {
  const current = await getCustomerSession();
  if (!uid || current?.id !== uid) throw new Error("لا يمكنك تعديل ملف حساب آخر.");

  const displayName = profile.displayName.trim();
  const phoneNumber = profile.phoneNumber.trim();
  if (!displayName) throw new Error("الاسم مطلوب.");
  if (displayName.length > 100) throw new Error("الاسم طويل جداً.");
  if (phoneNumber.length > 30) throw new Error("رقم الهاتف طويل جداً.");

  await customerApi("/api/v1/customer/profile", {
    method: "PATCH",
    body: JSON.stringify({ displayName, phoneNumber }),
  });
}