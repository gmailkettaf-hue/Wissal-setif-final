import { customerApi, getCustomerSession } from "../api";
import { validateRequestDraft, type RequestDraftInput } from "../lib/validation";

export async function createCustomerServiceRequest(uid: string, customerName: string, draft: RequestDraftInput): Promise<string> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يجب تسجيل الدخول لنشر طلب خدمة.");
  const validated = validateRequestDraft(draft);
  if (!validated.ok) throw new Error(validated.error);
  const result = await customerApi<{ requestId: string }>("/api/v1/customer/requests", {
    method: "POST",
    body: JSON.stringify({ ...validated.data, customerName }),
  });
  return result.requestId;
}