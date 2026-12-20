import { customerApi, getCustomerSession } from "../api";
import type { ServiceRequest } from "../types/wisal";

export async function listCustomerRequests(uid: string): Promise<ServiceRequest[]> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  const result = await customerApi<{ items: ServiceRequest[] }>("/api/v1/customer/requests");
  return result.items;
}