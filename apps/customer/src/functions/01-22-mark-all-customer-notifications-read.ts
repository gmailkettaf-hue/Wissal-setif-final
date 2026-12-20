import { customerApi, getCustomerSession } from "../api";

export async function markAllCustomerNotificationsRead(uid: string): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  await customerApi("/api/v1/customer/notifications/read-all", {
    method: "POST",
    body: JSON.stringify({}),
  });
}