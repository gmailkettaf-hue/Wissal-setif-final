import { customerApi, type CustomerAuthUser } from "../api";

export async function ensureCustomerProfile(user: CustomerAuthUser) {
  if (!user.id) throw new Error("تعذر تحديد حساب العميل.");
  const result = await customerApi<{ profile: Record<string, unknown> }>("/api/v1/customer/profile", {
    method: "POST",
    body: JSON.stringify({}),
  });
  return result.profile;
}