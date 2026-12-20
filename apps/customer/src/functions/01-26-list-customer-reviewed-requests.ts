import { customerApi, getCustomerSession } from "../api";

export async function listCustomerReviewedRequestIds(customerUid: string): Promise<Record<string, boolean>> {
  const user = await getCustomerSession();
  if (!user || user.id !== customerUid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  const result = await customerApi<{ items: Array<{ requestId: string }> }>("/api/v1/customer/reviews/requests");
  return Object.fromEntries(result.items.map((item) => [item.requestId, true]));
}